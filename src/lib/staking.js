// ============================================================
// Nexion staking integration — THE ONLY FILE where Nexion
// contract details live. UI-only scaffold until wired.
//
// ── TO WIRE THIS UP LATER, FILL IN: ─────────────────────────
// 1. STAKING_CONTRACT_ADDRESS — Nexion's staking contract for the
//    CashMoney collection (PulseChain, correct network!).
// 2. STAKING_ABI — the staking contract's ABI (at minimum the
//    stake/unstake/claim functions and a "staked tokens of owner"
//    view; exact names come from Nexion's docs or verified source).
// 3. REWARD_TOKEN — { address, symbol, decimals } of the reward
//    token, so the UI can display claimable amounts.
// 4. Which approve model Nexion uses:
//      a) setApprovalForAll(stakingContract, true) once, or
//      b) per-token approve(stakingContract, tokenId) before each stake.
//    Then complete the TODO bodies below.
// ============================================================

export const STAKING_CONTRACT_ADDRESS = '' // ← Nexion staking contract (empty = not configured)
export const STAKING_ABI = []              // ← Nexion staking ABI
export const REWARD_TOKEN = null           // ← { address, symbol, decimals }

const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000'

// True only when a real, non-zero, plausibly-valid address is set.
// Every exported function checks this — the app can never send an
// approve/transfer/stake at a zero, empty, or placeholder address.
export const isStakingConfigured =
  typeof STAKING_CONTRACT_ADDRESS === 'string' &&
  /^0x[0-9a-fA-F]{40}$/.test(STAKING_CONTRACT_ADDRESS) &&
  STAKING_CONTRACT_ADDRESS.toLowerCase() !== ZERO_ADDRESS

function assertConfigured() {
  if (!isStakingConfigured) {
    throw new Error('Staking not configured yet — Nexion contract details are pending.')
  }
}

// Token IDs the address currently has staked in Nexion.
// Returns bigint[] (empty array is a valid "nothing staked" answer).
export async function getStakedTokens(address) {
  assertConfigured()
  // TODO(wiring): read staked token IDs for `address` from the staking
  // contract (Nexion will expose something like stakedTokensOf(owner) /
  // tokensOfOwner(owner) — name TBD from their ABI).
  throw new Error('Staking not configured yet.')
}

// Stake the given CashMoney token IDs. `signer` = connected wallet signer.
export async function stake(signer, tokenIds) {
  assertConfigured()
  // TODO(wiring): standard flow —
  //   1. Approve the staking contract on the CashMoney NFT contract:
  //      either setApprovalForAll(STAKING_CONTRACT_ADDRESS, true) once,
  //      or approve(STAKING_CONTRACT_ADDRESS, id) per token (per Nexion's model).
  //   2. Call the staking contract's stake function with tokenIds
  //      (single or batch, per Nexion's ABI).
  //   3. Return the tx receipt so the UI can refresh both sections.
  throw new Error('Staking not configured yet.')
}

// Unstake the given token IDs back to the owner's wallet.
export async function unstake(signer, tokenIds) {
  assertConfigured()
  // TODO(wiring): call the staking contract's unstake/withdraw function
  // with tokenIds and return the tx receipt.
  throw new Error('Staking not configured yet.')
}

// Claim accumulated rewards.
export async function claimRewards(signer) {
  assertConfigured()
  // TODO(wiring): call the staking contract's claim/getReward function
  // and return the tx receipt. Display amounts using REWARD_TOKEN.
  throw new Error('Staking not configured yet.')
}
