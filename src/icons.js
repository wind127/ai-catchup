const paths = {
  archive:'M3 4h18v4H3z M5 8v12h14V8 M10 12h4',
  save:'M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4z',
  work:'M3 7h18v13H3z M9 7V4h6v3 M3 11q9 5 18 0 M12 12v3',
  calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2 M3 10h18 M8 3v4 M16 3v4 M8 15h2 M14 15h2',
  down:'M6 9l6 6 6-6', next:'M9 6l6 6-6 6', right:'M4 12h16m-7-7 7 7-7 7', back:'M20 12H4m7 7-7-7 7-7',
  x:'M6 6l12 12M18 6 6 18', check:'M4 12l5 5L20 6',
  link:'M14 4h6v6 M20 4l-9 9 M10 5H5v14h14v-5',
  copy:'M8 8h12v13H8z M4 16V3h12',
  download:'M12 3v12 M6 10l6 6 6-6 M4 16v5h16v-5',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 7v5l4 2',
  docs:'M5 3h10l4 4v14H5z M14 3v5h5 M9 12h6m-6 4h5',
  meetings:'M3 5h13v14H3z M16 10l5-3v10l-5-3',
  research:'M2 5q6-2 10 1 4-3 10-1v14q-6-2-10 1-4-3-10-1z M12 6v14',
  images:'M3 3h18v18H3z M3 17l6-6 7 7 M14 16l3-3 4 4M17 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
  planning:'M4 6l2 2 3-4m-5 9 2 2 3-4 M12 6h8m-8 7h8M5 20h15',
  video:'M3 5h18v14H3z M10 9l5 3-5 3Z',
  code:'M7 7l-5 5 5 5 M17 7l5 5-5 5 M14 4l-4 16',
  audio:'M12 3v18 M8 7v10 M16 6v12 M4 10v4 M20 10v4',
  slides:'M2 4h20 M4 4v12h16V4 M12 16v5 M8 21h8 M8 12l3-3 2 2 3-3',
  sheets:'M3 4h18v16H3z M3 9h18M3 14h18 M9 9v11 M15 9v11',
  writing:'M4 20l1-5L17 3l4 4L9 19z M14 6l4 4 M13 20h8',
  shopping:'M4 7h16l1 14H3z M8 10V7a4 4 0 1 1 8 0v3',
  automation:'M14 2 4 14h7l-1 8 10-12h-7z',
  github:'M12 .8a11.5 11.5 0 0 0-3.64 22.41c.58.11.79-.25.79-.56v-2.23c-3.21.7-3.89-1.36-3.89-1.36-.52-1.33-1.27-1.68-1.27-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.02 1.76 2.69 1.25 3.34.96.1-.74.4-1.25.73-1.54-2.56-.29-5.25-1.28-5.25-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.58.24 2.75.12 3.04.74.81 1.19 1.84 1.19 3.1 0 4.43-2.7 5.4-5.27 5.69.42.36.78 1.06.78 2.14v3.24c0 .32.21.68.79.56A11.5 11.5 0 0 0 12 .8Z'
};

export function icon(name) {
  const solid = name==='github';
  return `<svg class="icon" viewBox="0 0 24 24" fill="${solid?'currentColor':'none'}" stroke="${solid?'none':'currentColor'}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
}
