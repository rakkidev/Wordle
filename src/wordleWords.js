// Daily word pool — blockchain & Plugin themed. Grid sizes to each word (3–6 letters).
export const WORD_POOL = [
  { word: "TOKEN", tip: "Often traded, staked, or used as network fuel.", fact: "A token represents a digital asset or utility on a blockchain." },
  { word: "MINER", tip: "Works hard to add blocks in PoW chains.", fact: "Miners validate transactions and add new blocks in Proof-of-Work networks." },
  { word: "STAKE", tip: "Lock tokens to help secure the network.", fact: "Staking locks up tokens to help secure a Proof-of-Stake network." },
  { word: "CHAIN", tip: "Blocks linked together, one after another.", fact: "A blockchain is a chain of cryptographically linked blocks of data." },
  { word: "BLOCK", tip: "A batch of transactions sealed into the ledger.", fact: "A block bundles a batch of transactions into the ledger." },
  { word: "NODE", tip: "Any machine that stores and verifies chain data.", fact: "A node is any computer that stores and verifies the blockchain's data." },
  { word: "HASH", tip: "A unique fingerprint of data — one-way.", fact: "A hash is a fixed-size fingerprint of data, core to blockchain security." },
  { word: "ORACLE", tip: "Brings off-chain data onto the blockchain.", fact: "An oracle, like Plugin's, delivers reliable real-world data to smart contracts." },
  { word: "KEEPER", tip: "Watches conditions and triggers actions automatically.", fact: "Keeper nodes watch on-chain conditions and trigger contract actions automatically." },
  { word: "LEDGER", tip: "The shared record of every transaction.", fact: "A ledger is the shared record of all transactions on a blockchain." },
  { word: "BRIDGE", tip: "Moves assets between two different chains.", fact: "A bridge lets assets or data move between two different blockchains." },
  { word: "STAKER", tip: "Someone who locks tokens to earn rewards.", fact: "A staker locks tokens to help secure a Proof-of-Stake network and earns rewards." },
  { word: "MERKLE", tip: "A tree structure for verifying data integrity.", fact: "A Merkle tree efficiently verifies blockchain data integrity." },
  { word: "ROLLUP", tip: "Bundles many txs off-chain, settles on-chain.", fact: "A rollup bundles many transactions off-chain, then settles them in one chain transaction." },
  { word: "PLUGIN", tip: "Decentralized oracle infra: Feeds, VRF, Automation.", fact: "Plugin provides decentralized oracle infrastructure: Feeds, VRF, and Automation." },
  { word: "UPKEEP", tip: "An Automation job that runs when conditions are met.", fact: "Plugin Automation executes smart contract actions automatically when conditions are met." },
  { word: "FEED", tip: "Live price or data stream pushed on-chain.", fact: "Plugin Data Feeds deliver tamper-proof price and data updates on-chain." },
  { word: "GAS", tip: "The fee you pay to run a transaction.", fact: "Gas is the fee paid to execute operations on a blockchain network." },
  { word: "NFT", tip: "A unique, non-fungible on-chain asset.", fact: "An NFT is a non-fungible token representing a unique on-chain asset." },
  { word: "DAO", tip: "Governed by token holders, not a CEO.", fact: "A DAO is a Decentralized Autonomous Organization governed by token holders." },
  { word: "DEX", tip: "Trade tokens without a central operator.", fact: "A DEX is a decentralized exchange that trades assets without a central operator." },
  { word: "WALLET", tip: "Stores your keys and signs transactions.", fact: "A crypto wallet holds private keys and lets you interact with blockchains." },
  { word: "MINT", tip: "Create new tokens or NFTs on-chain.", fact: "Minting is the process of creating new tokens or NFTs on a blockchain." },
  { word: "YIELD", tip: "Returns earned from staking or liquidity.", fact: "Yield is the return earned by providing capital to DeFi protocols." },
  { word: "POOL", tip: "Shared liquidity used for swaps or lending.", fact: "Liquidity pools let users trade or earn fees by supplying assets." },
  { word: "VAULT", tip: "A smart contract that holds and manages assets.", fact: "Vaults automate strategies like lending or yield farming on deposited funds." },
  { word: "SWAP", tip: "Exchange one token for another.", fact: "A token swap trades one asset for another, often via an AMM or DEX." },
  { word: "FARM", tip: "Earn rewards by supplying liquidity.", fact: "Yield farming rewards users who provide liquidity to DeFi protocols." },
  { word: "VOTE", tip: "How DAO members decide on proposals.", fact: "On-chain voting lets token holders govern protocol changes democratically." },
  { word: "PROOF", tip: "Cryptographic evidence that something is true.", fact: "Zero-knowledge proofs verify facts without revealing the underlying data." },
  { word: "LAYER", tip: "Built on top of a base blockchain.", fact: "Layer 2 solutions scale blockchains by processing transactions off the main chain." },
  { word: "VALID", tip: "Accepted as correct by the network.", fact: "Validators confirm transactions and propose blocks in Proof-of-Stake systems." },
  { word: "RELAY", tip: "Forwards data or messages between systems.", fact: "Relayers pass signed messages or data between chains or off-chain services." },
  { word: "INDEX", tip: "Organizes on-chain data for fast lookup.", fact: "Blockchain indexers parse chain data into queryable databases for dApps." },
  { word: "ASSET", tip: "Anything of value represented on-chain.", fact: "On-chain assets include tokens, NFTs, and tokenized real-world items." },
  { word: "XDC", tip: "The native network this game runs on.", fact: "XDC Network is an enterprise-grade EVM-compatible blockchain for trade finance." },
  { word: "EVM", tip: "The virtual machine Ethereum dApps run on.", fact: "The EVM executes smart contract bytecode on Ethereum-compatible chains." },
  { word: "VRF", tip: "Verifiable random numbers for fair outcomes.", fact: "Plugin VRF provides provably fair randomness for games, NFTs, and lotteries." },
  { word: "LINK", tip: "Connects smart contracts to external data.", fact: "Oracle links bridge on-chain logic with real-world events and API data." },
  { word: "LOCK", tip: "Tokens held temporarily in a contract.", fact: "Time-locks and vesting schedules lock tokens until conditions are met." },
  { word: "BURN", tip: "Permanently remove tokens from supply.", fact: "Burning sends tokens to an unspendable address, reducing total supply." },
  { word: "SYNC", tip: "Catch up a node with the latest blocks.", fact: "Nodes sync by downloading and verifying blocks from peers on the network." },
  { word: "PEER", tip: "Another node on the same network.", fact: "Peer-to-peer networks let blockchain nodes share blocks without a central server." },
  { word: "SIGN", tip: "Prove you approve a transaction with your key.", fact: "Digital signatures verify that a transaction was authorized by the key holder." },
  { word: "BYTE", tip: "Smallest unit of data in computing.", fact: "Smart contract storage and calldata are measured in bytes on the EVM." }
];

export function wordForDay(dayIndex) {
  const idx = dayIndex % WORD_POOL.length;
  return WORD_POOL[idx];
}

export function wordsForDay(dayIndex, count = 3) {
  const n = WORD_POOL.length;
  const words = [];
  for (let i = 0; i < count; i++) {
    const idx = (dayIndex * count + i) % n;
    words.push(WORD_POOL[idx]);
  }
  return words;
}

export function isKnownWord(word) {
  return WORD_POOL.some((w) => w.word === word.toUpperCase());
}
