import { useState } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { go } from '@codemirror/lang-go';
import { oneDark } from '@codemirror/theme-one-dark';
import { Language } from '../types';

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language: Language;
  readOnly?: boolean;
}

const languageExtensions = {
  js: javascript(),
  ts: javascript({ typescript: true }),
  py: python(),
  go: go(),
};

export default function CodeEditor({ value, onChange, language, readOnly = false }: CodeEditorProps) {
  return (
    <CodeMirror
      value={value}
      onChange={onChange}
      extensions={[languageExtensions[language]]}
      theme={oneDark}
      readOnly={readOnly}
      basicSetup={{
        lineNumbers: true,
        highlightActiveLine: !readOnly,
        foldGutter: true,
        autocompletion: !readOnly,
        bracketMatching: true,
        closeBrackets: !readOnly,
      }}
      style={{ fontSize: '14px' }}
    />
  );
}
