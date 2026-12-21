const TOKEN = /(#[\p{L}\p{N}_]+|https?:\/\/[^\s<]+)/gu;

export function renderRichText(text) {
  return text.split(TOKEN).map((part, i) => {
    if (part.startsWith('#')) return <span key={i} className="hashtag">{part}</span>;
    if (/^https?:\/\//.test(part)) {
      return (
        <a key={i} href={part} target="_blank" rel="noopener noreferrer nofollow">
          {part}
        </a>
      );
    }
    return part;
  });
}
