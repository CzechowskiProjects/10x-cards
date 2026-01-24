#!/bin/bash
# Script to test GitHub Actions workflow locally
# Usage: ./scripts/test-workflow.sh [lint|unit-test|e2e-test|all]

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

cd "$PROJECT_DIR"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_info() {
    echo -e "${GREEN}ℹ${NC} $1"
}

print_error() {
    echo -e "${RED}✗${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}⚠${NC} $1"
}

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    print_error "Node.js is not installed. Please install Node.js 22."
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 22 ]; then
    print_warning "Node.js version is $NODE_VERSION. Recommended: Node.js 22"
fi

print_info "Testing workflow steps locally..."
echo ""

# Parse argument
TEST_TYPE=${1:-all}

case $TEST_TYPE in
    lint)
        print_info "Testing: Lint"
        echo ""
        print_info "Step 1: Installing dependencies..."
        npm ci
        echo ""
        print_info "Step 2: Running linter..."
        npm run lint
        echo ""
        print_info "✅ Lint test passed!"
        ;;
    
    unit-test)
        print_info "Testing: Unit Tests"
        echo ""
        print_info "Step 1: Installing dependencies..."
        npm ci
        echo ""
        print_info "Step 2: Running unit tests with coverage..."
        npm run test:coverage
        echo ""
        print_info "✅ Unit tests passed!"
        print_info "Coverage report available in: coverage/"
        ;;
    
    e2e-test)
        print_info "Testing: E2E Tests"
        echo ""
        print_info "Step 1: Installing dependencies..."
        npm ci
        echo ""
        print_info "Step 2: Installing Playwright browsers (Chromium only)..."
        npx playwright install --with-deps chromium
        echo ""
        print_info "Step 3: Building application..."
        npm run build
        echo ""
        print_info "Step 4: Running E2E tests..."
        print_warning "Make sure you have .env.test file with test environment variables!"
        npm run test:e2e
        echo ""
        print_info "✅ E2E tests passed!"
        ;;
    
    all)
        print_info "Testing all workflow steps..."
        echo ""
        
        # Lint
        print_info "=== Testing Lint ==="
        npm ci
        npm run lint
        echo ""
        
        # Unit tests
        print_info "=== Testing Unit Tests ==="
        npm run test:coverage
        echo ""
        
        # E2E tests
        print_info "=== Testing E2E Tests ==="
        print_warning "Make sure you have .env.test file with test environment variables!"
        npx playwright install --with-deps chromium
        npm run build
        npm run test:e2e
        echo ""
        
        print_info "✅ All tests passed!"
        ;;
    
    *)
        print_error "Unknown test type: $TEST_TYPE"
        echo ""
        echo "Usage: $0 [lint|unit-test|e2e-test|all]"
        exit 1
        ;;
esac
