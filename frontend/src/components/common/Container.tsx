type ContainerProps = {
  className?: string;
  children: React.ReactNode;
};

const Container = ({ className = "", children }: ContainerProps) => {
  return (
    <div className={`mx-auto w-full max-w-6xl px-5 sm:px-8 ${className}`}>
      {children}
    </div>
  );
};

export default Container;
