import { showMenu } from '../../menu/index.js';

// Edit text here
const TEXT = {
  description: 'Shows the interactive command menu.',
};

export default {
  name: 'menu',
  aliases: ['?'],
  category: 'general',
  description: TEXT.description,
  cooldown: 3000,
  execute: async ({ sock, m }) => {
    await showMenu(sock, m);
  }
};
