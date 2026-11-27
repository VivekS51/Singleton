import { ExternalLink, Newspaper } from "lucide-react";
import type { NewsArticle, SentimentLabel } from "@/types";
import { formatTimestamp } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface NewsFeedProps {
  title?: string;
  articles: NewsArticle[];
  sentimentBadge?: SentimentLabel | null;
}

function sentimentVariant(sentiment: SentimentLabel) {
  if (sentiment === "BULLISH") return "bullish" as const;
  if (sentiment === "BEARISH") return "bearish" as const;
  return "neutral" as const;
}

export function NewsFeed({
  title = "Latest Market News",
  articles,
  sentimentBadge,
}: NewsFeedProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Newspaper className="h-4 w-4 text-primary" />
          {title}
        </CardTitle>
        {sentimentBadge && (
          <Badge variant={sentimentVariant(sentimentBadge)}>
            AI Sentiment: {sentimentBadge}
          </Badge>
        )}
      </CardHeader>
      <CardContent>
        {articles.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No recent news articles available right now.
          </p>
        ) : (
          <div className="divide-y divide-border/60">
            {articles.slice(0, 8).map((article) => (
              <article key={article.id} className="py-3.5 first:pt-0 last:pb-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="font-medium text-zinc-300">
                        {article.source}
                      </span>
                      <span>•</span>
                      <span>{formatTimestamp(article.datetime)}</span>
                    </div>
                    <h4 className="text-sm font-medium leading-snug text-foreground">
                      {article.url ? (
                        <a
                          href={article.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-start gap-1 hover:text-primary hover:underline"
                        >
                          <span>{article.headline}</span>
                          <ExternalLink className="mt-0.5 h-3 w-3 shrink-0 opacity-70" />
                        </a>
                      ) : (
                        article.headline
                      )}
                    </h4>
                    {article.summary && (
                      <p className="line-clamp-2 text-xs text-muted-foreground">
                        {article.summary}
                      </p>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
