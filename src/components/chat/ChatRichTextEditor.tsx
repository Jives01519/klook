import { useRef } from 'react';
import { Bold } from 'lucide-react';
import { serializeChatEditor } from '@/lib/chatFormatting';

const highlightColors = [
  { name: 'Yellow highlight', value: '#fef08a' },
  { name: 'Green highlight', value: '#86efac' },
  { name: 'Blue highlight', value: '#93c5fd' },
  { name: 'Pink highlight', value: '#f9a8d4' },
  { name: 'Red highlight', value: '#fca5a5' },
  { name: 'Orange highlight', value: '#fdba74' },
];

const textColors = [
  { name: 'Black text', value: '#111827' },
  { name: 'White text', value: '#ffffff' },
  { name: 'Blue text', value: '#2563eb' },
  { name: 'Red text', value: '#dc2626' },
];

export default function ChatRichTextEditor({
  onChange,
}: {
  onChange: (storedText: string, plainText: string) => void;
}) {
  const editorRef = useRef<HTMLDivElement>(null);
  const selectionRef = useRef<Range | null>(null);

  const saveSelection = () => {
    const editor = editorRef.current;
    const selection = window.getSelection();
    if (editor && selection?.rangeCount && editor.contains(selection.anchorNode)) {
      selectionRef.current = selection.getRangeAt(0).cloneRange();
    }
  };

  const updateText = () => {
    if (!editorRef.current) return;
    const { storedText, plainText } = serializeChatEditor(editorRef.current);
    onChange(storedText, plainText);
    saveSelection();
  };

  const applyCommand = (command: string, value?: string) => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    const selection = window.getSelection();
    if (selectionRef.current) {
      selection?.removeAllRanges();
      selection?.addRange(selectionRef.current);
    }
    document.execCommand(command, false, value);
    updateText();
  };

  return (
    <div className="min-w-0 flex-1 rounded-lg border bg-background">
      <div role="toolbar" aria-label="Message formatting" className="flex flex-wrap items-center gap-1 border-b p-1.5">
        <button
          type="button"
          aria-label="Bold"
          title="Bold"
          onMouseDown={event => event.preventDefault()}
          onClick={() => applyCommand('bold')}
          className="flex h-8 w-8 items-center justify-center rounded border hover:bg-accent"
        >
          <Bold className="h-4 w-4" />
        </button>
        <span className="mx-1 h-5 border-l" />
        {highlightColors.map(color => (
          <button
            key={color.value}
            type="button"
            aria-label={color.name}
            title={color.name}
            onMouseDown={event => event.preventDefault()}
            onClick={() => applyCommand('hiliteColor', color.value)}
            className="h-6 w-6 rounded border border-foreground/20"
            style={{ backgroundColor: color.value }}
          />
        ))}
        <span className="mx-1 h-5 border-l" />
        {textColors.map(color => (
          <button
            key={color.value}
            type="button"
            aria-label={color.name}
            title={color.name}
            onMouseDown={event => event.preventDefault()}
            onClick={() => applyCommand('foreColor', color.value)}
            className="flex h-6 w-6 items-center justify-center rounded border border-foreground/20 text-xs font-bold"
            style={{ color: color.value }}
          >
            A
          </button>
        ))}
        <label className="flex h-8 cursor-pointer items-center gap-1 rounded border px-2 text-xs hover:bg-accent">
          Custom text color
          <input
            type="color"
            aria-label="Choose text color"
            className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
            onMouseDown={saveSelection}
            onChange={event => applyCommand('foreColor', event.target.value)}
          />
        </label>
      </div>
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-label="Type a message"
        aria-multiline="true"
        data-placeholder="Type a message..."
        onInput={updateText}
        onMouseUp={saveSelection}
        onKeyUp={saveSelection}
        onKeyDown={event => {
          if (event.key === 'Enter') {
            event.preventDefault();
            applyCommand(event.shiftKey ? 'insertLineBreak' : 'insertParagraph');
          }
        }}
        className="max-h-32 min-h-10 overflow-y-auto whitespace-pre-wrap break-words px-3 py-2 text-sm outline-none empty:before:block empty:before:content-[attr(data-placeholder)] empty:before:text-muted-foreground"
      />
    </div>
  );
}
