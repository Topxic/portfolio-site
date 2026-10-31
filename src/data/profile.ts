// Everything personal lives here. Values marked TODO still need your input.
export const profile = {
  name: 'Lorenz Oberhauser', // TODO: confirm the spelling you want on the site
  title: 'Software Engineer: Computer Graphics & Computer Vision',
  pitch:
    'I build real-time graphics: GPU fluid simulation, volumetric rendering and path tracing. ' +
    'I also spent two years in automotive computer vision and pre-development.',
  about: [
    'My focus is computer graphics: compute-shader simulation, ray marching and rendering engines ' +
      'that run on both OpenGL and WebGPU.',
    'Before that I worked for about two years on computer vision and pre-development in the ' +
      'automotive industry. I can only describe that work at a high level.',
    'I am looking for roles in real-time graphics, GPU compute or applied computer vision.',
  ],
  links: {
    github: 'https://github.com/Topxic',
    // TODO: add `email` and `linkedin` to show them in the Contact section and the CV.
    email: undefined as string | undefined,
    linkedin: undefined as string | undefined,
  },
  siteDescription:
    'Portfolio of a computer graphics engineer: live WebGPU demos of a smoke simulation, a volumetric ' +
    'cloud renderer and a path tracer, and the cross-platform engine behind them.',
};
