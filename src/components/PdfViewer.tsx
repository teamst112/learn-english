import { useCallback, useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { DocumentItem } from '../types/lesson';
import { UI_TEXT } from '../utils/i18n';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfViewerProps {
  lessonId: string;
  pdfs: DocumentItem[];
  texts: DocumentItem[];
  language: 'en' | 'vi';
}

export function PdfViewer({
  lessonId,
  pdfs,
  texts,
  language,
}: PdfViewerProps) {
  const t = UI_TEXT[language];
  const readableTexts = texts.filter((d) => !/\.(srt|vtt)$/i.test(d.name));
  const allDocs =
    pdfs.length > 0 || readableTexts.length > 0
      ? [...pdfs, ...readableTexts]
      : texts;

  const [selectedDocIndex, setSelectedDocIndex] = useState<number>(0);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [textContent, setTextContent] = useState<string | null>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [pageInput, setPageInput] = useState<string>('1');
  const [scale, setScale] = useState<number>(1.15);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isCssFullscreen, setIsCssFullscreen] = useState<boolean>(false);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const scrollViewportRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderTaskRef = useRef<pdfjsLib.RenderTask | null>(null);

  const activeDoc = allDocs[selectedDocIndex] ?? null;

  // Reset document index on lesson change
  useEffect(() => {
    setSelectedDocIndex(0);
    setPageNumber(1);
    setPageInput('1');
    setError(null);
  }, [lessonId]);

  // Listen for native fullscreen exit
  useEffect(() => {
    const handleFsChange = () => {
      setIsNativeFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Load selected PDF or Text file
  useEffect(() => {
    let cancelled = false;
    let loadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
    const abortController = new AbortController();

    async function loadDocument() {
      if (!activeDoc) {
        setPdfDoc(null);
        setTextContent(null);
        setNumPages(0);
        return;
      }

      setIsLoading(true);
      setError(null);
      setPdfDoc(null);
      setTextContent(null);
      setNumPages(0);
      setPageNumber(1);
      setPageInput('1');

      try {
        if (activeDoc.streamUrl) {
          const res = await fetch(activeDoc.streamUrl, {
            signal: abortController.signal,
          });
          if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
          }
          if (activeDoc.type === 'pdf') {
            const buffer = await res.arrayBuffer();
            if (cancelled) return;
            loadingTask = pdfjsLib.getDocument({
              data: new Uint8Array(buffer),
            });
            const loadedPdf = await loadingTask.promise;
            if (cancelled) {
              await loadingTask.destroy();
              return;
            }
            setPdfDoc(loadedPdf);
            setNumPages(loadedPdf.numPages);
          } else {
            const txt = await res.text();
            if (!cancelled) {
              setTextContent(txt);
            }
          }
        } else if (activeDoc.getFile) {
          const file = await activeDoc.getFile();
          if (cancelled) return;

          if (activeDoc.type === 'pdf') {
            const buffer = await file.arrayBuffer();
            if (cancelled) return;
            loadingTask = pdfjsLib.getDocument({
              data: new Uint8Array(buffer),
            });
            const loadedPdf = await loadingTask.promise;
            if (cancelled) {
              await loadingTask.destroy();
              return;
            }
            setPdfDoc(loadedPdf);
            setNumPages(loadedPdf.numPages);
          } else {
            const txt = await file.text();
            if (!cancelled) {
              setTextContent(txt);
            }
          }
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        if (!cancelled) {
          setError(t.pdfError);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadDocument();

    return () => {
      cancelled = true;
      abortController.abort();
      if (loadingTask) {
        loadingTask.destroy().catch(() => {});
      }
    };
  }, [activeDoc, t.pdfError]);

  // Render active PDF page onto high-DPI canvas
  useEffect(() => {
    let cancelled = false;

    async function renderPage() {
      if (!pdfDoc || !canvasRef.current) return;

      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // Ignore cancel error
        }
      }

      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled || !canvasRef.current) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');
        if (!context) return;

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        context.setTransform(dpr, 0, 0, dpr, 0, 0);

        const task = page.render({
          canvasContext: context,
          viewport,
          canvas,
        });
        renderTaskRef.current = task;
        await task.promise;
      } catch (err) {
        if (
          err &&
          typeof err === 'object' &&
          'name' in err &&
          (err as { name?: string }).name === 'RenderingCancelledException'
        ) {
          return;
        }
      }
    }

    renderPage();

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // Ignore
        }
      }
    };
  }, [pdfDoc, pageNumber, scale]);

  const goToPage = useCallback(
    (next: number) => {
      if (numPages <= 0) return;
      const clamped = Math.min(Math.max(1, next), numPages);
      setPageNumber(clamped);
      setPageInput(String(clamped));
      if (scrollViewportRef.current) {
        scrollViewportRef.current.scrollTop = 0;
      }
    },
    [numPages],
  );

  const handleFitWidth = async () => {
    if (!pdfDoc || !scrollViewportRef.current) return;
    try {
      const page = await pdfDoc.getPage(pageNumber);
      const baseViewport = page.getViewport({ scale: 1 });
      const availableWidth = scrollViewportRef.current.clientWidth - 48;
      if (availableWidth > 120 && baseViewport.width > 0) {
        const fitScale = Math.min(
          Math.max(0.5, Number((availableWidth / baseViewport.width).toFixed(2))),
          2.5,
        );
        setScale(fitScale);
      }
    } catch {
      // Ignore fit errors
    }
  };

  const toggleFullscreen = async () => {
    if (isNativeFullscreen) {
      try {
        await document.exitFullscreen();
      } catch {
        setIsNativeFullscreen(false);
      }
      return;
    }

    if (isCssFullscreen) {
      setIsCssFullscreen(false);
      return;
    }

    if (containerRef.current && 'requestFullscreen' in containerRef.current) {
      try {
        await containerRef.current.requestFullscreen();
        return;
      } catch {
        // Fallback to CSS overlay fullscreen if blocked inside iframe
      }
    }
    setIsCssFullscreen(true);
  };

  const isFullscreen = isNativeFullscreen || isCssFullscreen;

  if (allDocs.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200/70 dark:border-slate-800/90 bg-white/95 dark:bg-slate-900/95 shadow-sm shadow-indigo-950/[0.03] p-8 text-center text-sm text-slate-500 dark:text-slate-400">
        {t.noPdfInLesson}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`flex flex-col border border-slate-200/70 dark:border-slate-800/90 bg-white/95 dark:bg-slate-900/95 shadow-sm shadow-indigo-950/[0.04] overflow-hidden ${
        isCssFullscreen
          ? 'fixed inset-0 z-50 rounded-none'
          : isNativeFullscreen
            ? 'h-screen w-screen rounded-none'
            : 'rounded-2xl h-[680px] lg:h-[calc(100vh-11rem)] min-h-[480px]'
      }`}
    >
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-950/60">
        {/* Document selector or title */}
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="h-4 w-4 shrink-0 text-indigo-500 dark:text-indigo-400" />
          {allDocs.length > 1 ? (
            <select
              value={selectedDocIndex}
              onChange={(e) => setSelectedDocIndex(Number(e.target.value))}
              aria-label={t.documents}
              className="rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1 text-xs font-medium text-slate-800 dark:text-slate-200 max-w-[220px] truncate"
            >
              {allDocs.map((doc, idx) => (
                <option key={doc.id} value={idx}>
                  {doc.name}
                </option>
              ))}
            </select>
          ) : (
            <span
              className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate max-w-[220px] sm:max-w-xs"
              title={activeDoc?.name}
            >
              {activeDoc?.name}
            </span>
          )}
        </div>

        {/* Page & Zoom controls */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {activeDoc?.type === 'pdf' && numPages > 0 && (
            <div className="flex items-center gap-1 mr-1">
              <button
                type="button"
                onClick={() => goToPage(pageNumber - 1)}
                disabled={pageNumber <= 1}
                aria-label="Previous page"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-indigo-200 hover:text-indigo-700 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const parsed = parseInt(pageInput, 10);
                  if (!Number.isNaN(parsed)) goToPage(parsed);
                }}
                className="flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums"
              >
                <input
                  type="text"
                  inputMode="numeric"
                  value={pageInput}
                  onChange={(e) => setPageInput(e.target.value)}
                  onBlur={() => {
                    const parsed = parseInt(pageInput, 10);
                    if (!Number.isNaN(parsed)) goToPage(parsed);
                    else setPageInput(String(pageNumber));
                  }}
                  aria-label={t.page}
                  className="w-10 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-1 text-center text-xs text-slate-900 dark:text-slate-100"
                />
                <span>
                  {t.of} {numPages}
                </span>
              </form>

              <button
                type="button"
                onClick={() => goToPage(pageNumber + 1)}
                disabled={pageNumber >= numPages}
                aria-label="Next page"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-indigo-200 hover:text-indigo-700 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {activeDoc?.type === 'pdf' && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  setScale((s) => Math.max(0.5, Number((s - 0.15).toFixed(2))))
                }
                title={t.zoomOut}
                aria-label={t.zoomOut}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-indigo-200 hover:text-indigo-700 dark:hover:bg-slate-800 transition-colors"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>

              <span className="w-11 text-center text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                {Math.round(scale * 100)}%
              </span>

              <button
                type="button"
                onClick={() =>
                  setScale((s) => Math.min(2.5, Number((s + 0.15).toFixed(2))))
                }
                title={t.zoomIn}
                aria-label={t.zoomIn}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-indigo-200 hover:text-indigo-700 dark:hover:bg-slate-800 transition-colors"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={handleFitWidth}
                className="hidden sm:inline-flex h-8 items-center rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-200 hover:text-indigo-700 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                {t.fitWidth}
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? t.exitFullscreen : t.fullscreen}
            aria-label={isFullscreen ? t.exitFullscreen : t.fullscreen}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-indigo-200 hover:text-indigo-700 dark:hover:bg-slate-800 transition-colors"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Document Viewport */}
      <div
        ref={scrollViewportRef}
        className="flex-1 overflow-auto bg-slate-100 dark:bg-slate-950 p-4 sm:p-6"
      >
        {isLoading && (
          <div className="flex h-full items-center justify-center text-sm text-slate-500 dark:text-slate-400">
            {t.loadingPdf}
          </div>
        )}

        {error && (
          <div className="mx-auto max-w-md rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 p-4 text-sm text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        {!isLoading && !error && activeDoc?.type === 'pdf' && pdfDoc && (
          <div className="flex justify-center min-w-fit">
            <canvas
              ref={canvasRef}
              className="rounded shadow-sm bg-white block"
            />
          </div>
        )}

        {!isLoading &&
          !error &&
          activeDoc?.type === 'text' &&
          textContent !== null && (
            <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm p-6 sm:p-8">
              <pre className="whitespace-pre-wrap font-sans text-sm sm:text-base leading-relaxed text-slate-800 dark:text-slate-200">
                {textContent}
              </pre>
            </div>
          )}
      </div>
    </div>
  );
}
