import { getChatMessageBlocks, getChatMessagePreview, parseChatTextDocument, serializeChatEditor } from '@/lib/chatFormatting';

describe('formatted chat messages', () => {
  it('serializes paragraphs, bold text, and safe colors into structured content', () => {
    const editor = document.createElement('div');
    editor.innerHTML = '<div><strong>Important</strong> <span style="color: rgb(37, 99, 235); background-color: rgb(254, 240, 138);">notice</span></div><div>Next paragraph</div>';

    const serialized = serializeChatEditor(editor);
    const parsed = parseChatTextDocument(serialized.storedText);

    expect(serialized.plainText).toBe('Important notice\nNext paragraph');
    expect(parsed?.blocks).toHaveLength(2);
    expect(parsed?.blocks[0].runs).toEqual([
      { text: 'Important', bold: true, color: undefined, highlight: undefined },
      { text: ' ', bold: false, color: undefined, highlight: undefined },
      { text: 'notice', bold: false, color: '#2563eb', highlight: '#fef08a' },
    ]);
  });

  it('keeps legacy plain text safe and shows formatted previews without JSON', () => {
    const editor = document.createElement('div');
    editor.innerHTML = '<b>Reply</b><div>with details</div>';
    const stored = serializeChatEditor(editor).storedText;

    expect(getChatMessagePreview(stored)).toBe('Reply with details');
    expect(getChatMessageBlocks('<img src=x onerror=alert(1)>')).toEqual([
      { runs: [{ text: '<img src=x onerror=alert(1)>' }] },
    ]);
    expect(parseChatTextDocument('[[bluetuskr-chat-v1]]not-json')).toBeNull();
  });
});
