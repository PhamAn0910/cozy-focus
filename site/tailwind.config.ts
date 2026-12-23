import path from 'path';
import type { Config } from 'tailwindcss';
import base from '../tailwind.config';

const files = ['site/*.{ts,tsx,html}', 'src/components/WindowView.tsx', 'src/components/Scene.tsx'];
export default { ...base, content: files.map((file) => path.resolve(__dirname, '..', file)) } satisfies Config;
