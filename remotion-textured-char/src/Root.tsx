import React from "react";
import { Composition } from "remotion";
import { TexturedChar, FPS, W, H } from "./TexturedChar";

export const Root: React.FC = () => (
  <>
    <Composition
      id="TexturedChar"
      component={TexturedChar}
      width={W}
      height={H}
      fps={FPS}
      durationInFrames={120}
      defaultProps={{}}
    />
  </>
);
