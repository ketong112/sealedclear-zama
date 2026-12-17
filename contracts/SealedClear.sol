// SPDX-License-Identifier: BSD-3-Clause-Clear
pragma solidity ^0.8.24;

import {FHE, euint64, ebool, externalEuint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaBscConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title SealedClear
/// @notice Sealed-bid (Vickrey) allocation on BNB Smart Chain testnet with Zama FHE.
/// @dev Bids are euint64 handles. The contract keeps an encrypted highest bid,
///      encrypted second-highest bid and encrypted winner index. At close only
///      the winner index and the second price (clearing price) are made publicly
///      decryptable. Losing bids and the winning bid are never made public.
///      The optional auditor receives ACL access to the winning bid only.
///      Bid unit: micro-BNB (1 unit = 0.000001 BNB = 1e12 wei).
contract SealedClear is ZamaBscConfig {
    uint256 public constant MAX_BIDDERS = 32;
    uint256 public constant WEI_PER_MICRO = 1e12;
    uint64 public constant CLAIM_WINDOW = 3 days;

    enum Phase {
        Open,
        Closed,
        Revealed,
        Paid,
        Unsold,
        Expired
    }

    struct Lot {
        address seller;
        address auditor;
        uint64 reserveMicro;
        uint64 deadline;
        uint64 claimDeadline;
        bytes32 metadataHash;
        Phase phase;
        address[] bidders;
        euint64 highest;
        euint64 second;
        euint64 winnerIndex; // 1-based, 0 = no eligible bid
        address winner;
        uint64 clearingMicro;
    }

    uint256 public lotCount;
    mapping(uint256 => Lot) private _lots;
    mapping(uint256 => mapping(address => euint64)) private _bidOf;
    mapping(uint256 => mapping(address => ebool)) private _eligibleOf;
    mapping(uint256 => mapping(address => bool)) public hasBid;

    event LotCreated(
        uint256 indexed lotId,
        address indexed seller,
        address indexed auditor,
        uint64 reserveMicro,
        uint64 deadline,
        bytes32 metadataHash
    );
    event BidPlaced(uint256 indexed lotId, address indexed bidder, uint256 bidderIndex);
    event LotClosed(uint256 indexed lotId, bytes32 winnerIndexHandle, bytes32 clearingHandle);
    event LotRevealed(uint256 indexed lotId, address indexed winner, uint64 clearingMicro);
    event LotUnsold(uint256 indexed lotId);
    event LotPaid(uint256 indexed lotId, address indexed winner, uint64 clearingMicro);
    event LotExpired(uint256 indexed lotId);

    error LotNotFound();
    error WrongPhase();
    error BiddingEnded();
    error BiddingStillOpen();
    error SellerCannotBid();
    error AlreadyBid();
    error TooManyBidders();
    error BadDuration();
    error NotWinner();
    error ClaimEnded();
    error ClaimStillOpen();
    error WrongPayment(uint256 expectedWei, uint256 sentWei);
    error TransferFailed();

    function createLot(uint64 reserveMicro, uint64 durationSeconds, address auditor, bytes32 metadataHash)
        external
        returns (uint256 lotId)
    {
        if (durationSeconds == 0) revert BadDuration();
        lotId = ++lotCount;
        Lot storage lot = _lots[lotId];
        lot.seller = msg.sender;
        lot.auditor = auditor;
        lot.reserveMicro = reserveMicro;
        lot.deadline = uint64(block.timestamp) + durationSeconds;
        lot.metadataHash = metadataHash;
        lot.phase = Phase.Open;
        // Reserve is the public floor: highest/second start at reserve so a
        // single eligible bid clears at reserve and bids at or below reserve
        // can never become the leader.
        lot.highest = FHE.asEuint64(reserveMicro);
        lot.second = FHE.asEuint64(reserveMicro);
        lot.winnerIndex = FHE.asEuint64(0);
        FHE.allowThis(lot.highest);
        FHE.allowThis(lot.second);
        FHE.allowThis(lot.winnerIndex);
        emit LotCreated(lotId, msg.sender, auditor, reserveMicro, lot.deadline, metadataHash);
    }

    function placeBid(uint256 lotId, externalEuint64 encryptedBid, bytes calldata inputProof) external {
        Lot storage lot = _lot(lotId);
        if (lot.phase != Phase.Open) revert WrongPhase();
        if (block.timestamp >= lot.deadline) revert BiddingEnded();
        if (msg.sender == lot.seller) revert SellerCannotBid();
        if (hasBid[lotId][msg.sender]) revert AlreadyBid();
        if (lot.bidders.length >= MAX_BIDDERS) revert TooManyBidders();

        euint64 bid = FHE.fromExternal(encryptedBid, inputProof);
        FHE.allowThis(bid);
        FHE.allow(bid, msg.sender); // bidder can user-decrypt only their own bid

        ebool eligible = FHE.gt(bid, lot.reserveMicro);
        FHE.allowThis(eligible);
        FHE.allow(eligible, msg.sender); // bidder learns only above/below reserve

        uint64 myIndex = uint64(lot.bidders.length) + 1;
        ebool higher = FHE.gt(bid, lot.highest);
        // Vickrey update, all on ciphertext:
        // higher: second = old highest, highest = bid, winner = me
        // else:   second = max(second, bid), highest/winner unchanged
        // Strict gt means the earlier bidder wins a tie and pays the tied amount.
        euint64 newSecond = FHE.select(higher, lot.highest, FHE.max(lot.second, bid));
        euint64 newHighest = FHE.select(higher, bid, lot.highest);
        euint64 newWinner = FHE.select(higher, FHE.asEuint64(myIndex), lot.winnerIndex);
        lot.second = newSecond;
        lot.highest = newHighest;
        lot.winnerIndex = newWinner;
        FHE.allowThis(lot.second);
        FHE.allowThis(lot.highest);
        FHE.allowThis(lot.winnerIndex);

        _bidOf[lotId][msg.sender] = bid;
        _eligibleOf[lotId][msg.sender] = eligible;
        hasBid[lotId][msg.sender] = true;
        lot.bidders.push(msg.sender);
        emit BidPlaced(lotId, msg.sender, myIndex);
    }

    /// @notice Close after deadline. Only winner index + clearing price become
    ///         publicly decryptable. Auditor (if set) gets the winning bid only.
    function close(uint256 lotId) external {
        Lot storage lot = _lot(lotId);
        if (lot.phase != Phase.Open) revert WrongPhase();
        if (block.timestamp < lot.deadline) revert BiddingStillOpen();
        lot.phase = Phase.Closed;
        FHE.makePubliclyDecryptable(lot.winnerIndex);
        FHE.makePubliclyDecryptable(lot.second);
        if (lot.auditor != address(0)) {
            FHE.allow(lot.highest, lot.auditor);
        }
        emit LotClosed(lotId, euint64.unwrap(lot.winnerIndex), euint64.unwrap(lot.second));
    }

    /// @notice Anyone can finalize with the KMS-signed public decryption result.
    /// @param abiEncodedCleartexts SDK `abiEncodedClearValues` for
    ///        [winnerIndexHandle, clearingHandle], in that order.
    /// @param decryptionProof SDK `decryptionProof`.
    function finalize(uint256 lotId, bytes calldata abiEncodedCleartexts, bytes calldata decryptionProof) external {
        Lot storage lot = _lot(lotId);
        if (lot.phase != Phase.Closed) revert WrongPhase();
        bytes32[] memory handles = new bytes32[](2);
        handles[0] = euint64.unwrap(lot.winnerIndex);
        handles[1] = euint64.unwrap(lot.second);
        FHE.checkSignatures(handles, abiEncodedCleartexts, decryptionProof);
        (uint64 winnerIdx, uint64 clearing) = abi.decode(abiEncodedCleartexts, (uint64, uint64));
        if (winnerIdx == 0) {
            lot.phase = Phase.Unsold;
            emit LotUnsold(lotId);
            return;
        }
        lot.winner = lot.bidders[winnerIdx - 1];
        lot.clearingMicro = clearing;
        lot.claimDeadline = uint64(block.timestamp) + CLAIM_WINDOW;
        lot.phase = Phase.Revealed;
        emit LotRevealed(lotId, lot.winner, clearing);
    }

    function pay(uint256 lotId) external payable {
        Lot storage lot = _lot(lotId);
        if (lot.phase != Phase.Revealed) revert WrongPhase();
        if (msg.sender != lot.winner) revert NotWinner();
        if (block.timestamp >= lot.claimDeadline) revert ClaimEnded();
        uint256 expected = uint256(lot.clearingMicro) * WEI_PER_MICRO;
        if (msg.value != expected) revert WrongPayment(expected, msg.value);
        lot.phase = Phase.Paid;
        (bool ok,) = lot.seller.call{value: msg.value}("");
        if (!ok) revert TransferFailed();
        emit LotPaid(lotId, msg.sender, lot.clearingMicro);
    }

    function expire(uint256 lotId) external {
        Lot storage lot = _lot(lotId);
        if (lot.phase != Phase.Revealed) revert WrongPhase();
        if (block.timestamp < lot.claimDeadline) revert ClaimStillOpen();
        lot.phase = Phase.Expired;
        emit LotExpired(lotId);
    }

    function _lot(uint256 lotId) internal view returns (Lot storage lot) {
        if (lotId == 0 || lotId > lotCount) revert LotNotFound();
        lot = _lots[lotId];
    }

    // Views. Handles are public pointers; ACL decides who can decrypt them.
    function lotInfo(uint256 lotId)
        external
        view
        returns (
            address seller,
            address auditor,
            uint64 reserveMicro,
            uint64 deadline,
            uint64 claimDeadline,
            bytes32 metadataHash,
            Phase phase,
            uint256 bidderCount,
            address winner,
            uint64 clearingMicro
        )
    {
        Lot storage lot = _lot(lotId);
        return (
            lot.seller,
            lot.auditor,
            lot.reserveMicro,
            lot.deadline,
            lot.claimDeadline,
            lot.metadataHash,
            lot.phase,
            lot.bidders.length,
            lot.winner,
            lot.clearingMicro
        );
    }

    function bidders(uint256 lotId) external view returns (address[] memory) {
        return _lot(lotId).bidders;
    }

    function bidHandle(uint256 lotId, address bidder) external view returns (bytes32) {
        return euint64.unwrap(_bidOf[lotId][bidder]);
    }

    function eligibleHandle(uint256 lotId, address bidder) external view returns (bytes32) {
        return ebool.unwrap(_eligibleOf[lotId][bidder]);
    }

    function winnerIndexHandle(uint256 lotId) external view returns (bytes32) {
        return euint64.unwrap(_lot(lotId).winnerIndex);
    }

    function clearingHandle(uint256 lotId) external view returns (bytes32) {
        return euint64.unwrap(_lot(lotId).second);
    }

    function highestHandle(uint256 lotId) external view returns (bytes32) {
        return euint64.unwrap(_lot(lotId).highest);
    }
}
