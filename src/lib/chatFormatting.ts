export interface ChatTextRun {
  text: string;
  bold?: boolean;
  color?: string;
  highlight?: string;
}

export interface ChatTextBlock {
  runs: ChatTextRun[];
}

export interface ChatTextDocument {
  version: 1;
  blocks: ChatTextBlock[];
}

const CHAT_FORMAT_PREFIX = '[[klook-chat-v1]]';
const CHAT_FORMAT_PATTERN = /^\[\[[a-z0-9-]+-chat-v1\]\]/i;

function normalizeColor(color: unknown): string | undefined {
  if (typeof color !== 'string' || !color) return undefined;
  const trimmed = color.trim();
  if (/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(trimmed)) return trimmed.toLowerCase();

  const rgb = trimmed.match(/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/i);
  if (!rgb) return undefined;
  const channels = rgb.slice(1, 4).map(Number);
  if (channels.some(channel => channel > 255)) return undefined;
  return `#${channels.map(channel => channel.toString(16).padStart(2, '0')).join('')}`;
}

function isChatTextDocument(value: unknown): value is ChatTextDocument {
  if (!value || typeof value !== 'object') return false;
  const document = value as { version?: unknown; blocks?: unknown };
  return document.version === 1 && Array.isArray(document.blocks);
}

export function parseChatTextDocument(text: string): ChatTextDocument | null {
  if (!CHAT_FORMAT_PATTERN.test(text)) return null;
  try {
    const parsed: unknown = JSON.parse(text.slice(text.indexOf(']]') + 2));
    if (!isChatTextDocument(parsed)) return null;
    const blocks = parsed.blocks.map((block): ChatTextBlock => {
      if (!block || typeof block !== 'object' || !Array.isArray((block as ChatTextBlock).runs)) {
        return { runs: [] };
      }
      const runs = (block as ChatTextBlock).runs.flatMap((run): ChatTextRun[] => {
        if (!run || typeof run !== 'object' || typeof run.text !== 'string') return [];
        return [{
          text: run.text,
          bold: run.bold === true,
          color: normalizeColor(run.color),
          highlight: normalizeColor(run.highlight),
        }];
      });
      return { runs };
    });
    return { version: 1, blocks };
  } catch {
    return null;
  }
}

export function serializeChatEditor(root: HTMLElement): { plainText: string; storedText: string } {
  const blocks: ChatTextBlock[] = [{ runs: [] }];
  const currentBlock = () => blocks[blocks.length - 1];
  const newBlock = () => blocks.push({ runs: [] });

  const addText = (text: string, marks: Omit<ChatTextRun, 'text'>) => {
    const lines = text.split(/\r?\n/);
    lines.forEach((line, index) => {
      if (line) {
        const runs = currentBlock().runs;
        const previous = runs[runs.length - 1];
        if (
          previous &&
          previous.bold === marks.bold &&
          previous.color === marks.color &&
          previous.highlight === marks.highlight
        ) {
          previous.text += line;
        } else {
          runs.push({ text: line, ...marks });
        }
      }
      if (index < lines.length - 1) newBlock();
    });
  };

  const visit = (node: Node, marks: Omit<ChatTextRun, 'text'>) => {
    if (node.nodeType === Node.TEXT_NODE) {
      addText(node.textContent || '', marks);
      return;
    }
    if (!(node instanceof HTMLElement)) return;
    if (node.tagName === 'BR') {
      newBlock();
      return;
    }

    const isBlock = ['DIV', 'P', 'LI'].includes(node.tagName);
    if (isBlock && currentBlock().runs.length > 0) newBlock();
    const nextMarks = {
      bold: marks.bold || node.tagName === 'B' || node.tagName === 'STRONG',
      color: normalizeColor(node.style.color || node.getAttribute('color')) || marks.color,
      highlight: normalizeColor(node.style.backgroundColor) || marks.highlight,
    };
    node.childNodes.forEach(child => visit(child, nextMarks));
    if (isBlock && currentBlock().runs.length > 0) newBlock();
  };

  root.childNodes.forEach(node => visit(node, {}));
  while (blocks.length > 1 && blocks[blocks.length - 1].runs.length === 0) blocks.pop();

  const document: ChatTextDocument = { version: 1, blocks };
  const plainText = blocks.map(block => block.runs.map(run => run.text).join('')).join('\n');
  return {
    plainText,
    storedText: plainText.trim() ? `${CHAT_FORMAT_PREFIX}${JSON.stringify(document)}` : '',
  };
}

export function getChatMessagePreview(text: string): string {
  const document = parseChatTextDocument(text);
  if (!document) return text.replace(/\s+/g, ' ').trim();
  return document.blocks
    .map(block => block.runs.map(run => run.text).join(''))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getChatMessageBlocks(text: string): ChatTextBlock[] {
  const document = parseChatTextDocument(text);
  if (document) return document.blocks;
  return text.split(/\r?\n/).map(line => ({ runs: [{ text: line }] }));
}
