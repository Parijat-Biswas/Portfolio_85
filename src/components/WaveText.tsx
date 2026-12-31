/** Splits text into letters for the wave reveal, while screen readers still hear whole words. */
export function WaveText({ text }: { text: string }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="wave">
        {text.split(' ').map((word, w) => (
          <span className="wave-word" key={w}>
            {[...word].map((letter, i) => (
              <span data-letter key={i}>{letter}</span>
            ))}
          </span>
        ))}
      </span>
    </>
  );
}
