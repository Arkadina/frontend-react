import { useEffect, useRef, type ReactNode } from "react";

type InfiniteScrollProps = {
  isLoadingInitial: boolean;
  isLoadingMore: boolean;
  children: ReactNode;
  loadMore: () => void;
};

/** Chama `loadMore` quando o fim da lista se aproxima da área visível. */
function InfiniteScroll({ isLoadingInitial, isLoadingMore, children, loadMore }: InfiniteScrollProps) {
  const observerElement = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleIntersection(entries: IntersectionObserverEntry[]) {
      entries.forEach((entry) => {
        if (entry.isIntersecting && (!isLoadingMore || !isLoadingInitial)) {
          loadMore();
        }
      });
    }

    const observer = new IntersectionObserver(handleIntersection, {
      root: null,
      rootMargin: "100px",
      threshold: 0,
    });

    if (observerElement.current) {
      observer.observe(observerElement.current);
    }

    return () => observer.disconnect();
  }, [isLoadingMore, isLoadingInitial, loadMore]);

  return (
    <>
      {children}

      <div ref={observerElement} id="obs">
        {isLoadingMore && !isLoadingInitial && (
          <div className="wrapper flex justify-center items-center h-20">Carregando</div>
        )}
      </div>
    </>
  );
}

export default InfiniteScroll;
