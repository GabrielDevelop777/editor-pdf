import { usePdfEditor } from '../hooks/use-pdf-editor'
import { EditorHeader } from './editor-header'
import { WelcomeScreen } from './welcome-screen'
import { EditorToolbar } from './editor-toolbar'
import { DocumentWorkspace } from './document-workspace'

export function PdfEditor() {
  const editor = usePdfEditor()
  return (
    <main className="app-shell">
      <EditorHeader {...editor} />
      {!editor.file ? (
        <WelcomeScreen {...editor} />
      ) : (
        <section className="workspace">
          <EditorToolbar {...editor} />
          <DocumentWorkspace {...editor} />
        </section>
      )}
      <footer className="footer"><span>editart</span><span>Ferramentas simples para seus documentos.</span></footer>
    </main>
  )
}
