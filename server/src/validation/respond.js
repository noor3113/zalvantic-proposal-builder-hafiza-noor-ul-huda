const { z } = require('zod');

const respond = z.object({
  name: z.string().trim().min(2, 'Please type your full name').max(100),
});

const comment = z.object({
  name: z.string().trim().min(2, 'Please type your name').max(100),
  text: z.string().trim().min(1, 'Please write a comment').max(1000, 'The comment is too long'),
});

module.exports = { respond, comment };