import TiltViewer from './TiltViewer'
import { ipfsToHttp, thumb } from '../lib/ipfs'
import { IMAGES_CID } from '../config'

// Shared full-size zoom overlay with the interactive tilt/glare viewer.
// Builds the image straight from the images CID by token id, so every
// piece (minted or not) enlarges cleanly.
export default function NftZoom({ id, onClose }) {
  if (id == null) return null
  const src = thumb(ipfsToHttp(`ipfs://${IMAGES_CID}/${id}.png`), 1200)
  return (
    <div
      className="fixed inset-0 flex flex-col items-center justify-center gap-4 p-6"
      style={{ zIndex: 600, background: 'rgba(0,0,0,0.86)' }}
      onClick={onClose}
    >
      <div onClick={e => e.stopPropagation()}>
        <TiltViewer src={src} alt={`CashMoney #${id}`} />
      </div>
      <button type="button" onClick={onClose} className="btn-ghost px-5 py-2 text-xs">Close</button>
    </div>
  )
}
