import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[50vh] flex items-center justify-center p-8 bg-[#F9F9F9]">
          <div className="max-w-md w-full bg-white rounded-2xl p-8 climantra-card-shadow text-center">
            <h2 className="text-2xl font-heading text-[#294145] mb-3">Something Went Wrong</h2>
            <p className="text-sm text-[#666666] mb-6">
              An unexpected error occurred while rendering this view. Please reload the page.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="climantra-btn"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
