import React from 'react';
import {Composition} from 'remotion';
import {CanaryPromo} from './CanaryPromo';
import {DURATION, FPS} from './timing';
import {H, W} from './theme';

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="CanaryPromo"
      component={CanaryPromo}
      durationInFrames={DURATION}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{showCaptions: true}}
    />
    <Composition
      id="CanaryPromoClean"
      component={CanaryPromo}
      durationInFrames={DURATION}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{showCaptions: false}}
    />
    {/* German captions over the English voice */}
    <Composition
      id="CanaryPromoDe"
      component={CanaryPromo}
      durationInFrames={DURATION}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{showCaptions: true, lang: 'de'}}
    />
  </>
);
