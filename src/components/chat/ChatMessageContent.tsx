import { getChatMessageBlocks } from '@/lib/chatFormatting';

export default function ChatMessageContent({ text }: { text: string }) {
  const blocks = getChatMessageBlocks(text);

  return (
    <div className="space-y-1 break-words text-sm">
      {blocks.map((block, blockIndex) => (
        <p key={blockIndex} className="m-0 min-h-4 whitespace-pre-wrap">
          {block.runs.length === 0 ? <br /> : block.runs.map((run, runIndex) => (
            <span
              key={runIndex}
              className={run.highlight ? 'rounded-sm px-0.5' : undefined}
              style={{
                fontWeight: run.bold ? 700 : undefined,
                color: run.color,
                backgroundColor: run.highlight,
              }}
            >
              {run.text}
            </span>
          ))}
        </p>
      ))}
    </div>
  );
}
