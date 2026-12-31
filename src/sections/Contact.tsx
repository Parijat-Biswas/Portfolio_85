import { useState } from 'react';
import { WaveText } from '../components/WaveText';
import { profile } from '../content/portfolio';
import { contactTimeline } from '../motion/chapterTimeline';
import { useTimeline } from '../motion/useTimeline';

const bare = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

function CopyEmail() {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setState('copied');
    } catch {
      setState('failed');
    }
    setTimeout(() => setState('idle'), 2200);
  };
  return (
    <button type="button" className="copy" onClick={copy} data-state={state}>
      <span aria-live="polite">{state === 'copied' ? 'Email copied' : state === 'failed' ? 'Select it to copy' : 'Copy email'}</span>
    </button>
  );
}

export function Contact() {
  const ref = useTimeline(contactTimeline, 5);
  const rows = [
    { label: 'Email', value: profile.email, href: `mailto:${profile.email}`, empty: 'Your email address' },
    { label: 'GitHub', value: profile.github, href: profile.github, empty: 'Your GitHub link' },
    { label: 'LinkedIn', value: profile.linkedin, href: profile.linkedin, empty: 'Your LinkedIn link' },
    { label: 'Resume', value: profile.resume, href: profile.resume, empty: 'Your resume PDF' },
  ];
  return (
    <section id="contact" className="act act-contact" ref={ref} aria-labelledby="contact-title">
      <div className="pin">
        <div className="contact" data-live-from="0.4" data-live-to="1" data-focus-at="1">
          <h2 id="contact-title"><WaveText text="Get in touch" /></h2>
          <dl>
            {rows.map((r) => (
              <div key={r.label} data-row>
                <dt>{r.label}</dt>
                <dd data-empty={!r.value || undefined}>
                  {!r.value ? r.empty : r.label === 'Resume' ? (
                    <a href={r.href} download>Download resume</a>
                  ) : (
                    <a href={r.href} {...(r.label === 'Email' ? {} : { target: '_blank', rel: 'noreferrer' })}>{bare(r.value)}</a>
                  )}
                  {r.label === 'Email' && r.value && <CopyEmail />}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
