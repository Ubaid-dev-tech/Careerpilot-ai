import React from 'react';
import { Audio, Sequence, staticFile } from 'remotion';
import { linearTiming, TransitionSeries } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { slide } from '@remotion/transitions/slide';
import { Scene1Hook } from './scenes/Scene1Hook';
import { Scene2ATSAudit } from './scenes/Scene2ATSAudit';
import { Scene3Weakness } from './scenes/Scene3Weakness';
import { Scene4JobMatching } from './scenes/Scene4JobMatching';
import { Scene5Outro } from './scenes/Scene5Outro';

const TRANSITION_FRAMES = 15;

export const PromoVideo: React.FC = () => {
  return (
    <TransitionSeries>
      {/* Scene 1 (0–5s): 165 frames - 15 overlap = 150 net */}
      <TransitionSeries.Sequence durationInFrames={165}>
        <Scene1Hook />
        <Sequence from={10}>
          <Audio src={staticFile('voiceover/scene1.wav')} />
        </Sequence>
      </TransitionSeries.Sequence>

      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
      />

      {/* Scene 2 (5–11s): 195 frames - 15 overlap = 180 net */}
      <TransitionSeries.Sequence durationInFrames={195}>
        <Scene2ATSAudit />
        <Sequence from={12}>
          <Audio src={staticFile('voiceover/scene2.wav')} />
        </Sequence>
      </TransitionSeries.Sequence>

      <TransitionSeries.Transition
        presentation={slide({ direction: 'from-right' })}
        timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
      />

      {/* Scene 3 (11–18s): 225 frames - 15 overlap = 210 net */}
      <TransitionSeries.Sequence durationInFrames={225}>
        <Scene3Weakness />
        <Sequence from={12}>
          <Audio src={staticFile('voiceover/scene3.wav')} />
        </Sequence>
      </TransitionSeries.Sequence>

      <TransitionSeries.Transition
        presentation={slide({ direction: 'from-bottom' })}
        timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
      />

      {/* Scene 4 (18–25s): 225 frames - 15 overlap = 210 net */}
      <TransitionSeries.Sequence durationInFrames={225}>
        <Scene4JobMatching />
        <Sequence from={12}>
          <Audio src={staticFile('voiceover/scene4.wav')} />
        </Sequence>
      </TransitionSeries.Sequence>

      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
      />

      {/* Scene 5 (25–30s): 150 frames */}
      <TransitionSeries.Sequence durationInFrames={150}>
        <Scene5Outro />
        <Sequence from={12}>
          <Audio src={staticFile('voiceover/scene5.wav')} />
        </Sequence>
      </TransitionSeries.Sequence>
    </TransitionSeries>
  );
};
