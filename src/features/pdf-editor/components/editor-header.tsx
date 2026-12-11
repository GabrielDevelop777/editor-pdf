import { FileText, ShieldCheck, X } from 'lucide-react'
import type { usePdfEditor } from '../hooks/use-pdf-editor'

type Props = Pick<ReturnType<typeof usePdfEditor>, 'file' | 'reset'>

export function EditorHeader({ file, reset }: Props) {
  return (
    <header className="topbar">
      <a href="#" className="brand" aria-label="Editart início"><span className="brand-mark"><FileText size={19} /></span><span>editart</span></a>
      <div className="topbar-actions"><span className="privacy-note"><ShieldCheck size={15} /> Seus arquivos não saem do dispositivo</span>{file && <button className="button button-quiet" onClick={reset}><X size={16} /> Fechar arquivo</button>}</div>
    </header>
  )
}
