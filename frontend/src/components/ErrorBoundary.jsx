import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(_) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({
      errorMessage: error.toString(),
      errorInfo: errorInfo
    });
    console.error("ErrorBoundary caught an error", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-light flex flex-col items-center justify-center p-4 font-sans text-center">
          <div className="bg-white p-8 rounded-3xl shadow-xl max-w-lg w-full border border-red-100">
            <div className="w-20 h-20 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertTriangle size={40} />
            </div>
            <h2 className="text-2xl font-black text-dark mb-4">Oops! Something went wrong.</h2>
            <p className="text-gray-500 mb-8 font-medium">
              We encountered an unexpected error while loading this page. Please try refreshing.
            </p>
            <button 
              onClick={() => window.location.reload()} 
              className="w-full bg-dark text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 hover:bg-black transition-colors"
            >
              <RefreshCw size={20} /> Reload Page
            </button>
            
            {import.meta.env.DEV && (
              <details className="mt-8 text-left bg-gray-50 p-4 rounded-xl overflow-auto text-xs text-red-800 border border-red-100 max-h-60">
                <summary className="font-bold cursor-pointer mb-2 text-red-600">Error Details (Dev Only)</summary>
                <div className="whitespace-pre-wrap font-mono mt-2">
                  {this.state.error && this.state.error.toString()}
                  <br />
                  {this.state.errorInfo && this.state.errorInfo.componentStack}
                </div>
              </details>
            )}
          </div>
        </div>
      );
    }

    return this.props.children; 
  }
}

export default ErrorBoundary;
