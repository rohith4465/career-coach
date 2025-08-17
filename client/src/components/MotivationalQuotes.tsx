import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, Quote, Heart, Share } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import mithraLogo from "../assets/mithra-logo.png";

interface MotivationalQuote {
  id: string;
  quote: string;
  author: string;
  category: 'motivation' | 'career' | 'learning' | 'success' | 'perseverance';
  tags: string[];
}

interface MotivationalQuotesProps {
  category?: 'motivation' | 'career' | 'learning' | 'success' | 'perseverance';
  showControls?: boolean;
  autoRefresh?: boolean;
}

export default function MotivationalQuotes({ 
  category = 'motivation', 
  showControls = true,
  autoRefresh = false 
}: MotivationalQuotesProps) {
  const { toast } = useToast();
  const [currentQuoteIndex, setCurrentQuoteIndex] = useState(0);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());

  const { data: quotes, isLoading, refetch } = useQuery<MotivationalQuote[]>({
    queryKey: ['/api/motivational-quotes', category],
  });

  // Auto-refresh quotes every 30 seconds if enabled
  useEffect(() => {
    if (!autoRefresh || !quotes?.length) return;
    
    const interval = setInterval(() => {
      setCurrentQuoteIndex((prev) => (prev + 1) % quotes.length);
    }, 30000);

    return () => clearInterval(interval);
  }, [autoRefresh, quotes?.length]);

  const currentQuote: MotivationalQuote | null = quotes?.[currentQuoteIndex] || null;

  const nextQuote = () => {
    if (quotes?.length) {
      setCurrentQuoteIndex((prev) => (prev + 1) % quotes.length);
    }
  };

  const toggleFavorite = (quoteId: string) => {
    const newFavorites = new Set(favorites);
    if (newFavorites.has(quoteId)) {
      newFavorites.delete(quoteId);
      toast({
        title: "Removed from favorites",
        description: "Quote removed from your favorites",
      });
    } else {
      newFavorites.add(quoteId);
      toast({
        title: "Added to favorites",
        description: "Quote saved to your favorites",
      });
    }
    setFavorites(newFavorites);
  };

  const shareQuote = async (quote: MotivationalQuote) => {
    const text = `"${quote.quote}" - ${quote.author}`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Motivational Quote',
          text: text,
        });
      } catch (error) {
        // Fallback to clipboard
        navigator.clipboard.writeText(text);
        toast({
          title: "Copied to clipboard",
          description: "Quote copied to your clipboard",
        });
      }
    } else {
      navigator.clipboard.writeText(text);
      toast({
        title: "Copied to clipboard",
        description: "Quote copied to your clipboard",
      });
    }
  };

  if (isLoading) {
    return (
      <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20">
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!currentQuote) {
    return (
      <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20">
        <CardContent className="p-6 text-center">
          <Quote className="w-12 h-12 mx-auto text-gray-400 mb-4" />
          <p className="text-gray-600 dark:text-gray-400">
            No motivational quotes available at the moment.
          </p>
          <Button 
            onClick={() => refetch()} 
            variant="outline" 
            className="mt-4"
            data-testid="button-refresh-quotes"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card 
      className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border-l-4 border-l-blue-500"
      data-testid="motivational-quotes"
    >
      <CardContent className="p-6">
        <div className="space-y-4">
          {/* Quote Icon */}
          <div className="flex items-start gap-3">
            <Quote className="w-6 h-6 text-blue-500 mt-1 flex-shrink-0" />
            <div className="flex-1">
              {/* Quote Text */}
              <blockquote className="text-lg font-medium text-gray-900 dark:text-white leading-relaxed">
                "{currentQuote.quote}"
              </blockquote>
              
              {/* Author */}
              <p className="text-right text-gray-600 dark:text-gray-400 mt-3 font-medium">
                — {currentQuote.author}
              </p>
            </div>
          </div>

          {/* Tags and Category */}
          <div className="flex flex-wrap gap-2">
            <Badge variant="default" className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
              {currentQuote.category}
            </Badge>
            {currentQuote.tags.slice(0, 3).map((tag) => (
              <Badge key={tag} variant="outline" className="text-xs">
                {tag}
              </Badge>
            ))}
          </div>

          {/* Controls */}
          {showControls && (
            <div className="flex items-center justify-between pt-2 border-t border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => toggleFavorite(currentQuote.id)}
                  className={favorites.has(currentQuote.id) ? 'text-red-500' : ''}
                  data-testid="button-favorite-quote"
                >
                  <Heart className={`w-4 h-4 ${favorites.has(currentQuote.id) ? 'fill-current' : ''}`} />
                </Button>
                
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => shareQuote(currentQuote)}
                  data-testid="button-share-quote"
                >
                  <Share className="w-4 h-4" />
                </Button>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-500">
                  {currentQuoteIndex + 1} of {quotes?.length || 0}
                </span>
                
                <Button
                  size="sm"
                  variant="outline"
                  onClick={nextQuote}
                  data-testid="button-next-quote"
                >
                  <RefreshCw className="w-4 h-4 mr-1" />
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}