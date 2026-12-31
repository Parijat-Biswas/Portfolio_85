import '@fontsource-variable/doto/index.css';
import '@fontsource-variable/instrument-sans/index.css';
import '@fontsource/jetbrains-mono/latin-500.css';
import './styles/tokens.css';
import './styles/site.css';
import { createRoot } from 'react-dom/client';
import { ProgressRail } from './components/ProgressRail';
import { Stage } from './components/Stage';
import { fields } from './content/portfolio';
import { still } from './motion/mode';
import { Contact } from './sections/Contact';
import { FieldChapter } from './sections/FieldChapter';
import { Hero } from './sections/Hero';
import { Split } from './sections/Split';

document.documentElement.dataset.motion = still ? 'still' : 'full';

createRoot(document.getElementById('root')!).render(
  <>
    <Stage />
    <ProgressRail />
    <main>
      <Hero />
      <Split />
      {fields.map((field, i) => (
        <FieldChapter key={field.id} field={field} index={2 + i} />
      ))}
      <Contact />
    </main>
  </>,
);
