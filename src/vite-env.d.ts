/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly BASE_URL: string;
}

declare module '*?worker' {
  const WorkerFactory: {
    new (): Worker;
  };
  export default WorkerFactory;
}
