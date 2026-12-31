/**
 * Everything you need to edit lives in this file.
 *
 * Leave a value as '' (or a list as []) and the site shows a placeholder for it.
 * Fill it in and the placeholder is replaced. No other file needs to change.
 */

export interface Project {
  title: string;
  /** One or two sentences: what it does and what you did. */
  summary: string;
  stack?: string[];
  /** Put the picture in /public/projects and write '/projects/name.jpg' here. */
  image?: string;
  /** Describe the picture for people who can't see it. */
  imageAlt?: string;
  liveUrl?: string;
  codeUrl?: string;
}

export interface Field {
  id: 'ece' | 'ai' | 'cs';
  short: string;
  name: string;
  /** 4 to 8 works best. */
  skills: string[];
  /** The first project gets the large slot. Up to 3; empty slots show as in progress. */
  projects: Project[];
}

export const profile = {
  name: 'Parijat Biswas',
  /** One line: what you do and the job you want. */
  intro: '',
  email: '',
  github: '',
  linkedin: '',
  /** Put the PDF in /public and write '/resume.pdf' here. */
  resume: '',
};

export const fields: Field[] = [
  {
    id: 'ece',
    short: 'ECE',
    name: 'Electronics and communication',
    skills: [],
    projects: [],
    // Example project:
    // projects: [{
    //   title: 'Line-following robot',
    //   summary: 'What it does, and the part you designed.',
    //   stack: ['ESP32', 'KiCad'],
    //   image: '/projects/robot.jpg',
    //   imageAlt: 'The robot on its test track',
    //   codeUrl: 'https://github.com/...',
    // }],
  },
  { id: 'ai', short: 'AI', name: 'Artificial intelligence', skills: [], projects: [] },
  { id: 'cs', short: 'CS', name: 'Computer science', skills: [], projects: [] },
];

export const PROJECT_SLOTS = 3;
export const EMPTY_SKILL_SLOTS = 6;
