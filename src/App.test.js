import { act, fireEvent, render } from '@testing-library/react';
import App from './App';

jest.mock('./Flowchart', () => ({
  Flowchart: () => null,
  generateDot: () => ''
}));

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
  localStorage.clear();
});

test('clears the file selection for re-upload without losing the chosen file', async () => {
  jest.useFakeTimers();
  const read = jest.spyOn(FileReader.prototype, 'readAsText');
  const { container } = render(<App />);
  const input = container.querySelector('#file-upload');
  const data = [{ id: 'finish', description: 'Finish', parents: ['start'] }];
  const file = new File([JSON.stringify(data)], 'chart.json', { type: 'application/json' });

  // jsdom does not populate the file input's value when firing a change.
  Object.defineProperty(input, 'value', { writable: true, value: 'C:\\fakepath\\chart.json' });
  fireEvent.change(input, { target: { files: [file] } });
  expect(input).toHaveValue('');

  // Finish the real read without advancing the app's periodic refresh.
  await act(async () => {
    await new Promise(resolve => read.mock.instances[0].addEventListener('loadend', resolve));
  });
  const saved = JSON.parse(localStorage.getItem('flowData'));
  expect(saved).toContainEqual(expect.objectContaining(data[0]));
  expect(saved.find(item => item.id === 'start').children).toEqual(['finish']);
  expect(localStorage.getItem('currentItemId')).toBe('start');
  expect(container.querySelector('.consoleItem')).toBeNull();

  fireEvent.change(input, { target: { files: [] } });
  expect(read).toHaveBeenCalledTimes(1);
});
