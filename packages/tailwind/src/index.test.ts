import { tw } from './index';

describe('tw', () => {
  it('joins multiline class names into a single class list', () => {
    const color = 'text-white';

    expect(tw`
      flex
      items-center
      ${color}
    `).toBe('flex items-center text-white');
  });

  it('omits empty conditional values', () => {
    const optionalClass = undefined;

    expect(tw`
      flex
      ${false}
      ${optionalClass}
      items-center
    `).toBe('flex items-center');
  });
});
