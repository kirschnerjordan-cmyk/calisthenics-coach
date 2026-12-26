import { Component, type ReactNode } from 'react';
import { data } from '../engine/store';
import { downloadState } from '../engine/export';
import { Btn } from './kit';

/** If a screen crashes, the person sees a way out and a way to save their data, never a blank page. */
export class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="screen setup">
        <h1 className="display">This screen hit a problem</h1>
        <p className="sub">{data.get().who ? 'Your data is still saved on this device. Go back to Home to carry on, or export a copy first to be safe.' : 'Nothing is saved for a guest, so going back to Home starts the tour again. Export a copy first if you want to keep what you logged.'}</p>
        <div className="actions col">
          <Btn kind="pri" block onClick={() => { location.hash = '/'; location.reload(); }}>Back to Home</Btn>
          <Btn block onClick={() => downloadState(data.get().S)}>Export my data (JSON)</Btn>
        </div>
      </main>
    );
  }
}
