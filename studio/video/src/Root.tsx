import React from "react";
import { Composition } from "remotion";
import { EtiquetteEp1, EP1_TOTAL } from "./etiquette/Ep1";
import { EpisodeV2, v2Total } from "./etiquette/EpisodeV2";
import { EPISODES_V2 } from "./etiquette/episodesV2";
import { DictEpisode, dictTotal } from "./etiquette/DictEpisode";
import { DICT_EPISODES } from "./etiquette/dictEpisodes";
import { FPS } from "./theme";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="EtiquetteEp1" component={EtiquetteEp1} durationInFrames={EP1_TOTAL} fps={FPS} width={1080} height={1920} />
    {EPISODES_V2.map((ep) => (
      <Composition key={`v2-${ep.no}`} id={`EtiquetteEp${ep.no}v2`} component={EpisodeV2} defaultProps={{ spec: ep }} durationInFrames={v2Total(ep.timing)} fps={FPS} width={1080} height={1920} />
    ))}
    {DICT_EPISODES.map((ep) => (
      <Composition key={`d-${ep.series}`} id={`Dict${ep.series}`} component={DictEpisode} defaultProps={{ spec: ep }} durationInFrames={dictTotal(ep.timing)} fps={FPS} width={1080} height={1920} />
    ))}
  </>
);
