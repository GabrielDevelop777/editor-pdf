import { Trash2 } from 'lucide-react'
import type { usePdfEditor } from '../hooks/use-pdf-editor'

type Props = Pick<ReturnType<typeof usePdfEditor>, 'marks' | 'setMarks'>

export function AnnotationList({ marks, setMarks }: Props) {
  return (
    <div className="annotation-list"><div className="list-title">ANOTAÇÕES <span>{marks.length}</span></div>{marks.length === 0 ? <p className="empty-list">Suas anotações aparecerão aqui.</p> : marks.map((mark, index) => <div className="annotation-item" key={mark.id}><span className="annotation-index">{index + 1}</span><span>{mark.kind === 'text' ? (mark.text || 'Texto') : mark.kind === 'replacement' ? `Alteração: ${mark.text}` : 'Destaque'} · pág. {mark.page}</span><button aria-label="Remover anotação" onClick={() => setMarks((current) => current.filter((entry) => entry.id !== mark.id))}><Trash2 size={14} /></button></div>)}</div>
  )
}
