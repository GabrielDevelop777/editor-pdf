import type { usePdfEditor } from '../hooks/use-pdf-editor'

type Props = Pick<ReturnType<typeof usePdfEditor>, 'tool' | 'placeMark' | 'canvasRef' | 'page' | 'editTextMode' | 'textBlocks' | 'selectTextBlock' | 'marks' | 'pageScale'>

export function PdfCanvas({ tool, placeMark, canvasRef, page, editTextMode, textBlocks, selectTextBlock, marks, pageScale }: Props) {
  return (
    <div className="page-scroll"><div className={`page-canvas ${tool ? 'placing' : ''}`} onClick={placeMark}>
      <canvas ref={canvasRef} aria-label={`Visualização da página ${page}`} />
      {editTextMode && textBlocks.map((block) => <button className={`text-target ${block.editable ? '' : 'text-target-unavailable'}`} key={block.id} style={{ left: block.left, top: block.top, width: block.width, height: block.height }} disabled={!block.editable} aria-label={`${block.editable ? 'Editar' : 'Indisponível para edição'}: ${block.text}`} title={block.editable ? `Editar: ${block.text}` : 'Fonte original não disponível para reutilização'} onClick={(event) => { event.stopPropagation(); selectTextBlock(block) }} />)}
      {marks.filter((mark) => mark.page === page).map((mark) => <div className={`mark mark-${mark.kind}`} key={mark.id} style={{ left: `${mark.x * 100}%`, top: `${mark.y * 100}%`, width: mark.width ? `${mark.width * 100}%` : undefined, height: mark.height ? `${mark.height * 100}%` : undefined, fontSize: mark.fontSize ? `${mark.fontSize * pageScale}px` : undefined, fontFamily: mark.fontFamily || (mark.fontName === 'TimesRoman' ? 'serif' : mark.fontName === 'Courier' ? 'monospace' : undefined), fontWeight: mark.bold ? 700 : undefined, textAlign: mark.alignment }}>{mark.kind !== 'highlight' ? mark.text : ''}</div>)}
    </div></div>
  )
}
