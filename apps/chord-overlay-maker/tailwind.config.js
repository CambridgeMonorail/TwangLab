const { createGlobPatternsForDependencies } = require('@nx/react/tailwind');
const { join } = require('path');
const UITailwindConfig = require('@chord-overlay-maker/ui/tailwind.config');

/** @type {import('tailwindcss').Config} */
module.exports = {
  ...UITailwindConfig,
  content: [
    ...UITailwindConfig.content,
    join(
      __dirname,
      '{src,pages,components,app}/**/*!(*.stories|*.spec).{ts,tsx,html}'
    ),
    ...createGlobPatternsForDependencies(__dirname),
  ],
};
