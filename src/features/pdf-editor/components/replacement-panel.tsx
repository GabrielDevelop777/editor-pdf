import { X } from 'lucide-react'
import type { usePdfEditor } from '../hooks/use-pdf-editor'

type Props = Pick<ReturnType<typeof usePdfEditor>, 'selectedBlock' | 'setSelectedBlock' | 'replacementText' | 'setReplacementText' | 'replacementSupported' | 'applyReplacement'>

export function ReplacementPanel({ selectedBlock, setSelectedBlock, replacementText, setReplacementText, replacementSupported, applyReplacement }: Props) {
  if (!selectedBlock) return null
  return (
    <div className="text-editor-panel">
      <div className="list-title">SUBSTITUIR TRECHO <button className="panel-close" aria-label="Cancelar edição" onClick={() => setSelectedBlock(null)}><X size={14} /></button></div>
      <p className="selected-source" title={selectedBlock.text}>Original: “{selectedBlock.text}”</p>
      <p className="source-font-info">Fonte original: {selectedBlock.fontLabel} · {selectedBlock.fontSize.toFixed(1)} pt</p>
      <label className="text-label" htmlFor="replacement-text">Novo texto</label>
      <textarea id="replacement-text" value={replacementText} onChange={(event) => setReplacementText(event.target.value)} rows={3} />
      {!replacementSupported && <p className="text-warning" role="status">A fonte original não possui todos esses caracteres. A substituição será bloqueada para não trocar a fonte.</p>}
      <button className="button button-primary apply-replacement" disabled={!replacementSupported} onClick={applyReplacement}>Aplicar substituição</button>
      <p className="text-warning">A substituição cobre o texto visualmente; o conteúdo original continua no PDF. Não use como redação segura de dados confidenciais.</p>
    </div>
  )
}
