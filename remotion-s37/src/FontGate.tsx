import React, { useEffect, useState } from "react";
import { cancelRender, continueRender, delayRender, staticFile } from "remotion";

// Fonts live in public/fonts (copied from ~/.fonts by finish_s34.sh). Urbanist = voice, DM Mono = data.
export const FontGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [handle] = useState(() => delayRender("fonts"));
  const [ok, setOk] = useState(false);
  useEffect(() => {
    const faces = [
      new FontFace("Urbanist", `url(${staticFile("fonts/Urbanist.ttf")})`, { weight: "100 900" }),
      new FontFace("DM Mono", `url(${staticFile("fonts/DMMono-Regular.ttf")})`, { weight: "400" }),
      new FontFace("DM Mono", `url(${staticFile("fonts/DMMono-Medium.ttf")})`, { weight: "500" }),
    ];
    Promise.all(faces.map((f) => f.load()))
      .then((loaded) => {
        // TS 5.9 lib.dom FontFaceSet lacks .add() (runtime Chromium has it): cast once, behaviour unchanged.
        const fonts = document.fonts as unknown as { add: (font: FontFace) => void };
        loaded.forEach((f) => fonts.add(f));
        setOk(true);
        continueRender(handle);
      })
      .catch((e) => cancelRender(e));
  }, [handle]);
  return ok ? <>{children}</> : null;
};
