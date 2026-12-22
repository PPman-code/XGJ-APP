import { useId } from 'react';
import { Button } from '../../../components/ui/Button';
import type { Recommendation } from './aira-recommendations';

const mascotUrl = `${import.meta.env.BASE_URL}pages/teacher-app/v1/home/guanzai.png`;

export function AiraRecommendations({ recommendations, disabled, onSend }: {
  recommendations: readonly Recommendation[];
  disabled?: boolean;
  onSend: (prompt: string) => void;
}) {
  return <div className="aira-recommendation-list" aria-label="推荐问法">
    {recommendations.map(({ icon, title, description }) => (
      <button key={title} type="button" className="aira-recommendation" disabled={disabled} onClick={() => onSend(title)}>
        <span className="aira-recommendation-icon" aria-hidden="true">{icon}</span>
        <span className="aira-recommendation-copy">
          <strong>{title}</strong>
          <span>{description}</span>
        </span>
      </button>
    ))}
  </div>;
}

export function AiraWelcome({ prompts = [], recommendations, groupNumber, groupCount, disabled = false, description = '你的智校教学与教务 AI 伙伴', onRefresh, onSend }: {
  prompts?: readonly string[];
  recommendations?: readonly Recommendation[];
  groupNumber: number;
  groupCount: number;
  description?: string;
  disabled?: boolean;
  onRefresh: () => void;
  onSend: (prompt: string) => void;
}) {
  const headingId = useId();
  const [featuredPrompt, ...secondaryPrompts] = prompts;

  return (
    <section className="v3-aira-hero" aria-labelledby={headingId}>
      <div className="v3-aira-hero-header">
        <div className="v3-aira-hero-mascot" aria-hidden="true">
          <img src={mascotUrl} width="84" height="90" alt="" />
        </div>
        <div className="v3-aira-hero-copy">
          <h2 id={headingId}>Hi, 我是 AIRA</h2>
          <p>{description}</p>
        </div>
      </div>

      <div className="v3-aira-hero-card">
        <div className="v3-aira-prompt-heading">
          <span className="v3-aira-hero-label">今天我们可以聊一聊</span>
          <Button variant="text" size="sm" icon="refresh"
            onClick={onRefresh}>换一批</Button>
          <span className="sr-only" role="status">推荐问法，第 {groupNumber} 批，共 {groupCount} 批</span>
        </div>
        {recommendations ? <AiraRecommendations recommendations={recommendations} disabled={disabled} onSend={onSend} /> : <>
        {featuredPrompt && (
          <button
            type="button"
            className="v3-aira-featured-prompt"
            disabled={disabled}
            onClick={() => onSend(featuredPrompt)}
          >
            <span>{featuredPrompt}</span>
            <span className="v3-aira-featured-arrow" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                <path d="M3.5 8H12.5M12.5 8L8.5 4M12.5 8L8.5 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </button>
        )}
        <div className="v3-aira-prompts" aria-label="推荐问法">
          {secondaryPrompts.map(prompt => (
            <button
              key={prompt}
              type="button"
              className="v3-aira-prompt-chip"
              disabled={disabled}
              onClick={() => onSend(prompt)}
            >
              <span>{prompt}</span>
              <svg className="v3-aira-prompt-return" width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M3 10.5H11.5C12.3284 10.5 13 9.82843 13 9V4.5M3 10.5L5.5 8M3 10.5L5.5 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" transform="scale(-1 1) translate(-16 0)" />
              </svg>
            </button>
          ))}
        </div>
        </>}
      </div>
    </section>
  );
}
