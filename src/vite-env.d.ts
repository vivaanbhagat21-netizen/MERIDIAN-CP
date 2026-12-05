/// <reference types="vite/client" />

type MeredianApi = {
  invoke: (channel: string, payload?: unknown) => Promise<any>;
  on: (channel: string, callback: (data: any) => void) => () => void;
};

interface Window {
  meredian: MeredianApi;
}
