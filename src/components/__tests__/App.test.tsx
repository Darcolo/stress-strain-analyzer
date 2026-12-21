import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../../App';

describe('MohrLab UI Smoke Tests', () => {
  it('renders all tabs without console errors and loads validation cases', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(<App />);

    // Default tab: 2D Stress Analysis
    expect(screen.getByText('2D Stress State Inputs')).toBeInTheDocument();
    expect(screen.getAllByText('100.0000 MPa').length).toBeGreaterThan(0);

    // Switch to Validation & Theory tab
    fireEvent.click(screen.getByRole('button', { name: /Validation & Theory/i }));
    expect(screen.getByText('Hand-Calculated Validation Scenarios')).toBeInTheDocument();

    // All 4 validation cards show PASS
    const passBadges = screen.getAllByText('PASS');
    expect(passBadges.length).toBeGreaterThanOrEqual(4);

    // Load Stress Case 2 into Stress Analyzer
    const loadButtons = screen.getAllByRole('button', { name: /Load in Analyzer/i });
    expect(loadButtons).toHaveLength(4);
    fireEvent.click(loadButtons[1]); // Stress Case 2
    expect(screen.getByText('2D Stress State Inputs')).toBeInTheDocument();
    expect(screen.getByText('85.0000 MPa')).toBeInTheDocument();

    // Switch back to Validation and load Rosette Case 2 (Delta)
    fireEvent.click(screen.getByRole('button', { name: /Validation & Theory/i }));
    const loadButtonsAgain = screen.getAllByRole('button', { name: /Load in Analyzer/i });
    fireEvent.click(loadButtonsAgain[3]); // Delta Case 2
    expect(screen.getByText('Strain Rosette Inputs')).toBeInTheDocument();
    expect(screen.getByText('588.6751 με')).toBeInTheDocument();
    expect(screen.getByText('46.5367 MPa')).toBeInTheDocument();

    // Transfer Rosette stress state to 2D Stress Analyzer
    fireEvent.click(
      screen.getByRole('button', { name: /Send Stress State to 2D Stress Analyzer/i })
    );
    expect(screen.getByText('2D Stress State Inputs')).toBeInTheDocument();
    const thetaInput = screen.getByLabelText(/Plane Angle θ/i) as HTMLInputElement;
    expect(thetaInput.value).toBe('0');
    expect(screen.getByText('46.5367 MPa')).toBeInTheDocument();

    expect(errorSpy).not.toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  it('shows inline validation errors without crashing on partial or invalid inputs', () => {
    render(<App />);

    // Type "-" in sigma_x -> should show error and preserve last valid 100.0000 MPa
    const sxInput = screen.getByLabelText(/Normal Stress σx/i);
    fireEvent.change(sxInput, { target: { value: '-' } });
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getAllByText('100.0000 MPa').length).toBeGreaterThan(0);

    // Switch to Strain Rosette and enter invalid Poisson's ratio 0.6
    fireEvent.click(screen.getByRole('button', { name: /Strain Rosette/i }));
    const nuInput = screen.getByLabelText(/Poisson's Ratio ν/i);
    fireEvent.change(nuInput, { target: { value: '0.6' } });
    const alert = screen.getByRole('alert');
    expect(within(alert).getByText(/Poisson's ratio/i)).toBeInTheDocument();
  });
});
