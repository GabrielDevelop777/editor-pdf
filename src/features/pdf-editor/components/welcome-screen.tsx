import { Download, Highlighter, LoaderCircle, Pencil, Upload } from 'lucide-react'
import type { usePdfEditor } from '../hooks/use-pdf-editor'

type Props = Pick<ReturnType<typeof usePdfEditor>, 'inputRef' | 'loading' | 'error' | 'loadFile'>

export function WelcomeScreen({ inputRef, loading, error, loadFile }: Props) {
  return (
    <section className="welcome">
      <div className="eyebrow"><span className="eyebrow-dot" /> PDF EDITOR ONLINE</div>
      <h1>Seu PDF.<br /><span>Do seu jeito.</span></h1>
      <p className="intro">Adicione e ajuste textos, destaque trechos e baixe seu documento — sem enviar seus arquivos.</p>
      <button className="upload-card" onClick={() => inputRef.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const picked = e.dataTransfer.files[0]; if (picked) void loadFile(picked) }}>
        <span className="upload-icon">{loading ? <LoaderCircle className="spin" size={25} /> : <Upload size={25} />}</span>
        <strong>{loading ? 'Abrindo seu PDF…' : 'Escolher arquivo PDF'}</strong>
        <span>ou arraste e solte aqui</span>
        <small>Seus arquivos são processados localmente no navegador</small>
      </button>
      <input ref={inputRef} type="file" accept="application/pdf,.pdf" className="sr-only" aria-label="Escolher arquivo PDF" onChange={(e) => { const picked = e.target.files?.[0]; if (picked) void loadFile(picked); e.target.value = '' }} />
      {error && <p className="error-message" role="alert">{error}</p>}
      <div className="feature-row"><div><Pencil size={17} /><span>Editar texto</span></div><div><Highlighter size={17} /><span>Destacar trechos</span></div><div><Download size={17} /><span>Exportar PDF</span></div></div>
    </section>
  )
}
