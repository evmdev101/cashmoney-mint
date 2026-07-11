import { useCallback, useEffect, useRef, useState } from 'react'
import { ethers } from 'ethers'
import { CASHMONEY_CONTRACT_ADDRESS, NETWORK, GALLERY_PAGE_SIZE } from '../config'
import { CASHMONEY_ABI } from '../abi/cashMoney'
import { ipfsToHttp, isPlaceholderUri, fetchWithTimeout } from '../lib/ipfs'

// Read-only provider, same pattern as useMintData (kept separate so the
// mint page code stays untouched). Exported for the Holders/Activity tabs.
export const readProvider = new ethers.JsonRpcProvider(NETWORK.RPC_URL, NETWORK.CHAIN_ID)
export const readContract = new ethers.Contract(CASHMONEY_CONTRACT_ADDRESS, CASHMONEY_ABI, readProvider)

// Module-level metadata cache: tokenId -> card. Survives filter switches
// and view changes so nothing is fetched twice. In-memory only.
const cardCache = new Map()

// Resolve one token into a renderable card. Never throws — any failure
// (placeholder CID, dead gateway, bad JSON) yields an "art coming soon" card.
// Exported so the mint reveal reuses the same pipeline + cache.
export async function resolveToken(id) {
  const key = id.toString()
  if (cardCache.has(key)) return cardCache.get(key)

  let card = { id: key, name: `CashMoney #${key}`, image: null, placeholder: true }
  try {
    const uri = await readContract.tokenURI(id)
    if (!isPlaceholderUri(uri)) {
      const res = await fetchWithTimeout(ipfsToHttp(uri))
      if (res.ok) {
        const meta = await res.json()
        const image = meta.image && !isPlaceholderUri(meta.image) ? ipfsToHttp(meta.image) : null
        card = {
          id: key,
          name: meta.name || `CashMoney #${key}`,
          image,
          placeholder: !image,
        }
      }
    }
  } catch {
    // keep the placeholder card
  }
  cardCache.set(key, card)
  return card
}

// ownerAddress: null = all minted tokens, address = only that wallet's.
export function useGallery(ownerAddress) {
  const [total, setTotal] = useState(null)
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  // Bumped whenever the filter changes so in-flight batches from the old
  // filter get dropped instead of mixing into the new list.
  const genRef = useRef(0)
  // Hard lock so overlapping calls (StrictMode double-effects, impatient
  // scrolling) can't start two batches at once.
  const inFlightRef = useRef(false)
  const itemsRef = useRef([])
  itemsRef.current = items

  const loadMore = useCallback(async () => {
    if (inFlightRef.current) return
    inFlightRef.current = true
    const gen = genRef.current
    setLoading(true)
    setError(null)
    try {
      // Scope size: whole collection or just the connected wallet's tokens
      let scopeTotal = total
      if (scopeTotal === null) {
        const t = ownerAddress
          ? await readContract.balanceOf(ownerAddress)
          : await readContract.totalSupply()
        scopeTotal = Number(t)
        if (genRef.current !== gen) return
        setTotal(scopeTotal)
      }

      const from = itemsRef.current.length
      const to = Math.min(from + GALLERY_PAGE_SIZE, scopeTotal)
      if (from >= to) return

      // Token IDs for this batch
      const ids = await Promise.all(
        Array.from({ length: to - from }, (_, k) => {
          const i = BigInt(from + k)
          return ownerAddress
            ? readContract.tokenOfOwnerByIndex(ownerAddress, i)
            : readContract.tokenByIndex(i)
        })
      )
      if (genRef.current !== gen) return

      // Show the cards immediately as "loading", then fill in metadata
      setItems(prev => [...prev, ...ids.map(id => ({ id: id.toString(), name: `CashMoney #${id}`, image: null, placeholder: true, pending: true }))])

      const cards = await Promise.all(ids.map(resolveToken))
      if (genRef.current !== gen) return
      setItems(prev => prev.map(item => cards.find(c => c.id === item.id) ?? item))
    } catch (err) {
      console.error('Gallery load failed:', err)
      if (genRef.current === gen) setError('Could not load NFTs from PulseChain. Tap to retry.')
    } finally {
      // Always release, even if the filter changed mid-flight — the trigger
      // effect below restarts the first batch for the new filter.
      inFlightRef.current = false
      setLoading(false)
    }
  }, [ownerAddress, total])

  // Reset + load first batch whenever the filter changes
  useEffect(() => {
    genRef.current += 1
    setTotal(null)
    setItems([])
    setError(null)
  }, [ownerAddress])

  useEffect(() => {
    if (total === null && !loading) loadMore()
  }, [total, loading, loadMore])

  const hasMore = total !== null && items.length < total

  return { total, items, loading, error, hasMore, loadMore }
}
