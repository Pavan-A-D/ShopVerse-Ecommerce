const Loader = () => {
  return (
    <div className="flex min-h-[60vh] items-center justify-center" role="status" aria-label="Loading">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-hairline-strong border-t-ink-primary" />
    </div>
  );
};

export default Loader;
