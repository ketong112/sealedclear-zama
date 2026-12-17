// BSC testnet integration path for SealedClear, using the Zama SDK preset.
// Status: proven live on BSC testnet 18 Dec 2026. Encrypt, sealed bids,
// close, public decrypt and finalize all ran through the testnet relayer.
// Note clearValues is a record keyed by handle in SDK 3.9.2, not an array.
// The node transport variant lives in scripts/live-demo.mjs.
// The SDK is an optionalDependency: its transitive @fhevm/sdk unpacks to
// about 70 MB, so local tests and the demo do not install it.

export const BSC_TESTNET = {
  chainId: 97,
  // Values below are read from the @zama-fhe/sdk 3.9.2 bscTestnet preset and
  // cross-checked against @fhevm/solidity 0.14.9 ZamaConfig (ACL and KMS match).
  relayerUrl: "https://relayer.testnet.zama.org", // shared testnet relayer, no API key
  network: "https://bsc-testnet.bnbchain.org",
  aclContractAddress: "0x9Adac873Ae2f737AF011f0778305Cff0B220ac36",
  kmsContractAddress: "0x1F7CAD0c05fDED5F988683AdfDB4F242b310cdcB",
};

export async function createBscTestnetSdk(ethereum) {
  let sdkPkg, webPkg, chainsPkg, ethersPkg;
  try {
    sdkPkg = await import("@zama-fhe/sdk");
    webPkg = await import("@zama-fhe/sdk/web");
    chainsPkg = await import("@zama-fhe/sdk/chains");
    ethersPkg = await import("@zama-fhe/sdk/ethers");
  } catch {
    throw new Error(
      "Zama SDK not installed. Run npm install (optional deps included) in a bundler project first.",
    );
  }
  const config = ethersPkg.createConfig({
    chains: [chainsPkg.bscTestnet],
    ethereum,
    relayers: { [chainsPkg.bscTestnet.id]: webPkg.web() },
    telemetry: "off",
  });
  return new sdkPkg.ZamaSDK(config);
}

// Encrypt one bid for placeBid(lotId, encryptedBid, inputProof).
export async function encryptBid(sdk, { contractAddress, userAddress, bidMicro }) {
  const { encryptedValues, inputProof } = await sdk.encrypt({
    values: [{ value: BigInt(bidMicro), type: "euint64" }],
    contractAddress,
    userAddress,
  });
  return { encryptedBid: encryptedValues[0], inputProof };
}

// After close(), publicly decrypt [winnerIndexHandle, clearingHandle] and
// return exactly what finalize(lotId, abiEncodedCleartexts, decryptionProof)
// expects. Handles must be in that order.
export async function decryptClearing(sdk, { winnerIndexHandle, clearingHandle }) {
  const result = await sdk.decryption.decryptPublicValues([winnerIndexHandle, clearingHandle]);
  return {
    abiEncodedCleartexts: result.abiEncodedClearValues,
    decryptionProof: result.decryptionProof,
    clearValues: result.clearValues,
  };
}
