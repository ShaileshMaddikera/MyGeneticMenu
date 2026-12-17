import React, { useState } from 'react';
import nutrientData from '../NutrientValue.json';
import { analyzeGenome, parseGenome, wantedSnps } from '../lib/genome';
import './Upload.css';

// Only these markers are kept from the ~600k rows of a raw DNA file.
const WANTED = wantedSnps(nutrientData);

const FORMAT_NAMES = {
  '23andme': '23andMe',
  ancestrydna: 'AncestryDNA',
  myheritage: 'MyHeritage',
};

const Upload = ({ onAnalysisComplete }) => {
  const [parsed, setParsed] = useState(null);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    setParsed(null);
    setError('');
    if (!file) {
      setFileName('');
      return;
    }

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      // Parse once on load and keep only the markers we use, rather than
      // holding the whole multi-megabyte file in React state.
      const result = parseGenome(event.target.result, WANTED);
      if (result.rows === 0) {
        setError("This doesn't look like a raw DNA file. Try the .txt or .csv export from 23andMe, AncestryDNA or MyHeritage.");
        return;
      }
      setParsed(result);
    };
    reader.onerror = () => setError('Could not read that file.');
    reader.readAsText(file);
  };

  const performAnalysis = () => {
    if (!parsed) return;
    const results = analyzeGenome(parsed.snps, nutrientData);
    if (onAnalysisComplete) {
      onAnalysisComplete(results);
    }
  };

  const found = parsed ? Object.keys(parsed.snps).length : 0;

  return (
    <div className="card-custom">
      <h5 className="card-custom-title">Upload DNA & Analyze</h5>
      <p className="card-custom-text">Upload your raw DNA file (23andMe, AncestryDNA or MyHeritage) to see your personalized traits.</p>
      <div className="upload-container">
        <label htmlFor="dna-upload" className="upload-label">
          {fileName ? `Selected: ${fileName}` : 'Choose a file...'}
        </label>
        <input
          type="file"
          className="upload-input"
          accept=".txt,.csv"
          onChange={handleFileChange}
          id="dna-upload"
        />
        <button
          className="btn-custom-primary"
          type="button"
          onClick={performAnalysis}
          disabled={!parsed}
        >
          Analyze
        </button>
      </div>
      {error && <p className="card-custom-text" role="alert">{error}</p>}
      {parsed && (
        <p className="card-custom-text">
          {FORMAT_NAMES[parsed.format] ?? 'Raw DNA'} file: found {found} of the {WANTED.size} markers we check.
        </p>
      )}
    </div>
  );
};

export default Upload;
