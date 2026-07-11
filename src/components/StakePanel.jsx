import { useEffect, useState } from 'react'
import { useGallery } from '../hooks/useGallery'
import { NftCard } from './Gallery'
import {
  isStakingConfigured, getStakedTokens, stake, unstake, claimRewards, REWARD_TOKEN,
} from '../lib/staking'

function Banner({ tone, children }) {
  const colors = tone === 'error'
    ? { border: '#f87171', bg: 'rgba(248, 113, 113, 0.12)', text: '#f87171' }
    : { border: 'var(--red)', bg: 'color-mix(in srgb, var(--red) 12%, transparent)', text: 'var(--red)' }
  return (
    <div className="rounded-md border px-4 py-3 text-xs leading-5" style={{ borderColor: colors.border, background: colors.bg, color: colors.text }}>
      {children}
    </div>
  )
}

function SectionTitle({ children, hint }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <h2 className="font-cashx-display text-2xl font-extrabold uppercase tracking-wide">{children}</h2>
      {hint && <span className="muted text-xs">{hint}</span>}
    </div>
  )
}

export default function StakePanel({ wallet }) {
  const owned = useGallery(wallet.isConnected ? wallet.address : null)
  const [selected, setSelected] = useState(() => new Set())
  const [staked, setStaked] = useState([])
  const [actionError, setActionError] = useState(null)

  // Staked tokens — only queried once a real staking contract is configured.
  // Until then the section renders its intentional "coming soon" empty state.
  useEffect(() => {
    if (!isStakingConfigured || !wallet.isConnected) {
      setStaked([])
      return
    }
    getStakedTokens(wallet.address)
      .then(ids => setStaked(ids.map(id => id.toString())))
      .catch(err => {
        console.error('getStakedTokens failed:', err)
        setStaked([])
      })
  }, [wallet.isConnected, wallet.address])

  function toggle(id) {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  // Handlers are belt-and-suspenders: buttons are disabled while staking is
  // unconfigured, AND the staking module itself refuses to run unconfigured.
  async function run(action) {
    setActionError(null)
    try {
      await action()
    } catch (err) {
      setActionError(err?.message || 'Action failed.')
    }
  }

  const stakeDisabled = !isStakingConfigured || selected.size === 0
  const count = selected.size

  if (!wallet.isConnected) {
    return (
      <div className="panel w-full max-w-5xl p-8 text-center">
        <h1 className="font-cashx-display text-3xl font-extrabold uppercase tracking-wide">Stake</h1>
        <p className="muted mt-3 text-sm">Connect your wallet to see and stake your CashMoney NFTs.</p>
        <button onClick={wallet.connect} className="btn-accent mt-5 px-5 py-2.5 text-xs font-bold">Connect Wallet</button>
      </div>
    )
  }

  return (
    <div className="w-full max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-cashx-display text-3xl font-extrabold uppercase tracking-wide">Stake</h1>
          <p className="muted mt-1 text-xs">Stake CashMoney NFTs on Nexion to earn rewards.</p>
        </div>
      </div>

      {!isStakingConfigured && (
        <div className="mt-4">
          <Banner tone="info">
            Staking not yet configured — Nexion integration goes live after mainnet launch.
            Everything below is a preview; stake, unstake, and claim are disabled until then.
          </Banner>
        </div>
      )}
      {actionError && (
        <div className="mt-3">
          <Banner tone="error">{actionError}</Banner>
        </div>
      )}

      {/* ── Your NFTs (selectable) ─────────────────────────── */}
      <section className="mt-8">
        <SectionTitle hint={owned.total !== null ? `${owned.total} owned` : 'loading…'}>
          Your NFTs
        </SectionTitle>

        {owned.items.length > 0 ? (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {owned.items.map(card => {
              const isSelected = selected.has(card.id)
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => toggle(card.id)}
                  className="relative rounded-[9px] text-left"
                  style={isSelected ? { boxShadow: '0 0 0 2px var(--red)' } : undefined}
                  aria-pressed={isSelected}
                >
                  <NftCard card={card} />
                  {isSelected && (
                    <span
                      className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold"
                      style={{ background: 'var(--red)', color: 'var(--panel)' }}
                    >
                      ✓
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        ) : owned.total === 0 && !owned.loading ? (
          <div className="panel mt-4 p-8 text-center">
            <p className="muted text-sm">You don't own any CashMoney NFTs yet — head to the Mint tab.</p>
          </div>
        ) : (
          <div className="panel mt-4 p-8 text-center">
            <p className="muted text-sm">Loading your NFTs…</p>
          </div>
        )}

        {owned.hasMore && (
          <div className="mt-4 flex justify-center">
            <button type="button" onClick={owned.loadMore} disabled={owned.loading} className="btn-ghost px-5 py-2.5 text-xs">
              {owned.loading ? 'Loading…' : 'Load more'}
            </button>
          </div>
        )}

        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="muted text-xs">
            {count === 0 ? 'Select NFTs to stake' : `${count} selected`}
          </span>
          <button
            type="button"
            disabled={stakeDisabled}
            onClick={() => run(() => stake(wallet.signer, [...selected]))}
            className="btn-accent px-5 py-2.5 text-xs font-bold"
            title={!isStakingConfigured ? 'Staking not yet configured' : undefined}
          >
            Stake{count > 0 ? ` (${count})` : ''}
          </button>
        </div>
      </section>

      {/* ── Staked ─────────────────────────────────────────── */}
      <section className="mt-10">
        <SectionTitle hint={isStakingConfigured ? `${staked.length} staked` : 'coming soon'}>
          Staked
        </SectionTitle>

        {staked.length > 0 ? (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {staked.map(id => (
              <NftCard key={id} card={{ id, name: `CashMoney #${id}`, image: null, placeholder: true }} />
            ))}
          </div>
        ) : (
          <div className="panel mt-4 p-8 text-center">
            <p className="muted text-sm">
              {isStakingConfigured
                ? 'Nothing staked yet.'
                : 'Your staked NFTs and rewards will appear here once Nexion staking is live.'}
            </p>
          </div>
        )}

        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="muted text-xs">
            Rewards: {REWARD_TOKEN ? REWARD_TOKEN.symbol : 'TBA'}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={!isStakingConfigured || staked.length === 0}
              onClick={() => run(() => unstake(wallet.signer, staked))}
              className="btn-ghost px-5 py-2.5 text-xs"
              title={!isStakingConfigured ? 'Staking not yet configured' : undefined}
            >
              Unstake
            </button>
            <button
              type="button"
              disabled={!isStakingConfigured}
              onClick={() => run(() => claimRewards(wallet.signer))}
              className="btn-accent px-5 py-2.5 text-xs font-bold"
              title={!isStakingConfigured ? 'Staking not yet configured' : undefined}
            >
              Claim
            </button>
          </div>
        </div>
      </section>

    </div>
  )
}
