import React from 'react';

// This is a self-contained component emulating the style of shadcn/ui's AlertDialog.
// All necessary styling is done with Tailwind CSS classes.

const AlertCircle = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="h-6 w-6 text-white" // Changed from text-black
  >
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="8" x2="12" y2="12" />
    <line x1="12" y1="16" x2="12.01" y2="16" />
  </svg>
);

const SearchSlash = () => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-6 w-6 text-white" // Changed from text-black
    >
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
        <line x1="11" y1="8" x2="11" y2="14" />
        <line x1="8" y1="11" x2="14" y2="11" />
    </svg>
);

const Box = () => (
    <svg 
        xmlns="http://www.w3.org/2000/svg" 
        width="24" height="24" 
        viewBox="0 0 24 24" 
        fill="none" 
        stroke="currentColor" 
        strokeWidth="2" 
        strokeLinecap="round" 
        strokeLinejoin="round" 
        className="h-12 w-12 text-gray-500"
    >
        <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
        <polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline>
        <line x1="12" y1="22.08" x2="12" y2="12"></line>
    </svg>
);


// Mimicking shadcn/ui's AlertDialog components using basic divs and Tailwind CSS
const AlertDialog = ({ children }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
    {children}
  </div>
);

const AlertDialogContent = ({ children }) => (
  <div className="relative w-full max-w-md overflow-hidden rounded-xl border border-gray-700 bg-[#18181B] text-white shadow-2xl duration-200">
    {/* Changed: bg-white -> bg-[#18181B], border-black -> border-gray-700, text-black -> text-white */}
    <div className="p-6">{children}</div>
  </div>
);

const AlertDialogHeader = ({ children }) => (
  <div className="flex flex-col space-y-2 text-center sm:text-left">
    {children}
  </div>
);

const AlertDialogTitle = ({ children }) => (
  <h2 className="text-lg font-semibold tracking-tight">{children}</h2>
);

const AlertDialogDescription = ({ children }) => (
  <p className="text-sm text-gray-400">{children}</p>
  // Changed: text-neutral-800 -> text-gray-400
);

const AlertDialogFooter = ({ children }) => (
  <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
    {children}
  </div>
);

const Button = ({ children, onClick, className }) => (
  <button
    onClick={onClick}
    className={`inline-flex h-10 w-full items-center justify-center whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:ring-red-500 disabled:pointer-events-none disabled:opacity-50 sm:w-auto ${className}`}
    // Changed: focus-visible:ring-black/50 to a more theme-appropriate style
  >
    {children}
  </button>
);


export function ErrorComponent() {
  const [isOpen, setIsOpen] = React.useState(true);
  const timeoutRef = React.useRef(null);

  // This function closes the popup and sets a timer to reopen it.
  const handleCloseAndRetry = () => {
    setIsOpen(false);
    if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = setTimeout(() => {
        setIsOpen(true);
    }, 10000);
  };

  // Cleans up the timeout if the component unmounts.
  React.useEffect(() => {
    return () => {
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }
    };
  }, []);


  if (!isOpen) {
    // Return null to render nothing while the popup is closed.
    return null;
  }

  return (
    <div className="font-sans">
      <AlertDialog>
        <AlertDialogContent>
          <AlertDialogHeader>
            <div className="flex items-center space-x-2">
              <AlertCircle />
              <AlertDialogTitle>Backend Service Unavailable</AlertDialogTitle>
            </div>
            <AlertDialogDescription>
              We're unable to connect to our backend services at the moment. This might be due to scheduled maintenance or an unexpected outage. Please try again in a few minutes.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
             <Button
                onClick={handleCloseAndRetry}
                className="border border-gray-600 bg-transparent hover:bg-gray-700/50"
                // Changed button style
            >
                Close
            </Button>
            <Button
                onClick={() => window.location.reload()}
                className="bg-[#E50914] text-white hover:bg-red-700"
                // Changed button style
            >
                Retry
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export function NotFoundComponent() {
    const [isOpen, setIsOpen] = React.useState(true);

    const goHome = () => {
        // In a real app (like Next.js), you'd use useRouter().push('/')
        window.location.href = '/';
    }

    if (!isOpen) {
        return (
            <div className="flex h-screen w-screen items-center justify-center bg-[#0B0B0B] p-4">
                 <Button
                    onClick={() => setIsOpen(true)}
                    className="bg-[#E50914] text-white hover:bg-red-700"
                    // Changed button style
                >
                    Show Not Found Popup
                </Button>
            </div>
        );
    }


    return (
        <div className="font-sans">
            <AlertDialog>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <div className="flex items-center space-x-2">
                            <SearchSlash />
                            <AlertDialogTitle>404 - Page Not Found</AlertDialogTitle>
                        </div>
                        <AlertDialogDescription>
                            The page you are looking for doesn't seem to exist. You may have mistyped the address or the page may have moved.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <Button
                            onClick={() => setIsOpen(false)}
                            className="border border-gray-600 bg-transparent hover:bg-gray-700/50"
                            // Changed button style
                        >
                            Close
                        </Button>
                        <Button
                            onClick={goHome}
                            className="bg-[#E50914] text-white hover:bg-red-700"
                            // Changed button style
                        >
                            Go to Homepage
                        </Button>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}

export function EmptyStateComponent({ title, message, actionText, onAction }) {
    return (
        <div className="flex flex-col items-center justify-center text-center p-8 bg-[#18181B] border border-gray-800 rounded-xl">
            <Box />
            <h3 className="mt-4 text-lg font-semibold text-white">{title}</h3>
            <p className="mt-2 text-sm text-gray-400">{message}</p>
            {onAction && actionText && (
                 <button
                    onClick={onAction}
                    className="mt-6 px-5 py-2 bg-[#E50914] text-white rounded-lg text-sm font-semibold hover:bg-red-700 transition-colors"
                >
                    {actionText}
                </button>
            )}
        </div>
    );
}
