import { AlignCenter, AlignLeft, AlignRight, Highlighter, Plus, ScanText, Type } from 'lucide-react'
import { fontOptions } from '../constants'
import type { FontName } from '../types'
import { AnnotationList } from './annotation-list'
import { ReplacementPanel } from './replacement-panel'
import type { usePdfEditor } from '../hooks/use-pdf-editor'

type Props = Pick<ReturnType<typeof usePdfEditor>, 'marks' | 'setMarks' | 'editTextMode' | 'setEditTextMode' | 'setSelectedBlock' | 'setTool' | 'textBlocks' | 'selectedBlock' | 'replacementText' | 'setReplacementText' | 'replacementSupported' | 'applyReplacement' | 'tool' | 'text' | 'setText' | 'fontName' | 'setFontName' | 'fontSize' | 'setFontSize' | 'alignment' | 'setAlignment'>

export function EditorToolbar({ marks, setMarks, editTextMode, setEditTextMode, setSelectedBlock, setTool, textBlocks, selectedBlock, replacementText, setReplacementText, replacementSupported, applyReplacement, tool, text, setText, fontName, setFontName, fontSize, setFontSize, alignment, setAlignment }: Props) {
  return (
    <aside className="toolbar">
      <div className="toolbar-heading"><span>FERRAMENTAS</span><span className="tool-count">{marks.length}</span></div>
      <button className={`tool-button ${editTextMode ? 'selected' : ''}`} onClick={() => { setEditTextMode((current) => !current); setSelectedBlock(null); setTool(null) }}><ScanText size={18} /><span>Editar texto existente</span><span className="tool-plus">{textBlocks.length}</span></button>
      <div className="tool-hint">{editTextMode ? 'Clique em uma palavra ou trecho detectado na página.' : 'Selecione texto existente ou adicione novas anotações.'}</div>
       <ReplacementPanel selectedBlock={selectedBlock} setSelectedBlock={setSelectedBlock} replacementText={replacementText} setReplacementText={setReplacementText} replacementSupported={replacementSupported} applyReplacement={applyReplacement} />
      <button className={`tool-button ${tool === 'text' ? 'selected' : ''}`} onClick={() => { setEditTextMode(false); setTool(tool === 'text' ? null : 'text') }}><Type size={18} /><span>Adicionar texto</span><Plus size={14} className="tool-plus" /></button>
      <label className="text-label" htmlFor="annotation-text">Texto da anotação</label>
      <textarea id="annotation-text" value={text} onChange={(event) => setText(event.target.value)} placeholder="Digite o texto…" rows={2} />
      <div className="format-row"><label htmlFor="annotation-font">Fonte</label><select id="annotation-font" value={fontName} onChange={(event) => setFontName(event.target.value as FontName)}>{fontOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></div>
      <div className="format-row"><label htmlFor="annotation-size">Tamanho</label><input id="annotation-size" type="number" min="6" max="48" value={fontSize} onChange={(event) => setFontSize(Math.min(48, Math.max(6, Number(event.target.value) || 6)))} /></div>
      <div className="alignment-control" aria-label="Alinhamento do texto">
        <button aria-label="Alinhar à esquerda" aria-pressed={alignment === 'left'} onClick={() => setAlignment('left')}><AlignLeft size={16} /></button>
        <button aria-label="Centralizar texto" aria-pressed={alignment === 'center'} onClick={() => setAlignment('center')}><AlignCenter size={16} /></button>
        <button aria-label="Alinhar à direita" aria-pressed={alignment === 'right'} onClick={() => setAlignment('right')}><AlignRight size={16} /></button>
      </div>
      <button className={`tool-button ${tool === 'highlight' ? 'selected' : ''}`} onClick={() => { setEditTextMode(false); setTool(tool === 'highlight' ? null : 'highlight') }}><Highlighter size={18} /><span>Adicionar destaque</span><Plus size={14} className="tool-plus" /></button>
       <AnnotationList marks={marks} setMarks={setMarks} />
    </aside>
  )
}
