import * as pdfjsLib from 'pdfjs-dist';

// Configure PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

export interface ParsedResume {
  name: string;
  email: string;
  phone: string;
  text: string;
  missingFields: string[];
}

export const parseResume = async (file: File): Promise<ParsedResume> => {
  console.log('🔍 BROWSER PARSER - Processing file:', file.name, file.type);
  
  const result: ParsedResume = {
    name: '',
    email: '',
    phone: '',
    text: '',
    missingFields: []
  };

  try {
    let textContent = '';

    if (file.type === 'application/pdf') {
      // REAL PDF PARSING IN BROWSER
      console.log('🔍 BROWSER PARSER - Parsing PDF with pdfjs-dist...');
      
      const arrayBuffer = await file.arrayBuffer();
      
      try {
        // Load the PDF document
        const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
        console.log('🔍 BROWSER PARSER - PDF loaded, pages:', pdf.numPages);
        
        // Extract text from all pages
        let fullText = '';
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const textContent = await page.getTextContent();
          const pageText = textContent.items.map((item: any) => item.str).join(' ');
          fullText += pageText + '\n';
        }
        
        textContent = fullText;
        console.log('🔍 BROWSER PARSER - PDF text extracted:', textContent.substring(0, 200) + '...');
        
      } catch (pdfError) {
        console.error('🔍 BROWSER PARSER - PDF parsing failed:', pdfError);
        textContent = `PDF Resume: ${file.name}\n[Content extraction failed]`;
      }
      
    } else if (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      // For DOCX files - show message
      console.log('🔍 BROWSER PARSER - DOCX file detected');
      textContent = `DOCX Resume: ${file.name}\n[Upload a PDF file for automatic text extraction]`;
      
    } else {
      // For other file types
      console.log('🔍 BROWSER PARSER - Other file type:', file.type);
      textContent = `File: ${file.name}\n[Upload a PDF file for automatic parsing]`;
    }

    result.text = textContent;
    
    // EXTRACT DATA FROM PARSED CONTENT
    console.log('🔍 BROWSER PARSER - Extracting data from content...');
    
    result.email = extractEmail(textContent);
    result.phone = extractPhone(textContent);
    result.name = extractName(textContent);

    console.log('🔍 BROWSER PARSER - Extracted data:', {
      name: result.name,
      email: result.email,
      phone: result.phone
    });

    // If extraction failed, use filename
    if (!result.name) {
      result.name = extractNameFromFile(file.name);
      console.log('🔍 BROWSER PARSER - Using filename for name:', result.name);
    }

    // Check for missing fields
    if (!result.name) result.missingFields.push('name');
    if (!result.email) result.missingFields.push('email');
    if (!result.phone) result.missingFields.push('phone');

    console.log('🔍 BROWSER PARSER - Final result:', result);
    return result;

  } catch (error) {
    console.error('🔍 BROWSER PARSER - Overall error:', error);
    return {
      name: extractNameFromFile(file.name),
      email: '',
      phone: '',
      text: `File: ${file.name}`,
      missingFields: ['email', 'phone']
    };
  }
};

// EXTRACTION FUNCTIONS (same as before)

const extractEmail = (text: string): string => {
  const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
  const matches = text.match(emailRegex);
  
  if (matches) {
    for (const match of matches) {
      if (!match.includes('example.com') && !match.includes('test.com')) {
        return match;
      }
    }
    return matches[0];
  }
  return '';
};

const extractPhone = (text: string): string => {
  const phonePatterns = [
    /(\+?\d{1,2}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/g,
    /(\+?\(?\d{1,4}\)?[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/g,
    /\d{3}[-.]?\d{3}[-.]?\d{4}/g,
    /\(\d{3}\)\s?\d{3}[-.]?\d{4}/g
  ];

  for (const pattern of phonePatterns) {
    const matches = text.match(pattern);
    if (matches) {
      for (const match of matches) {
        const cleanMatch = match.replace(/\D/g, '');
        if (cleanMatch.length >= 10) {
          return match;
        }
      }
    }
  }
  return '';
};

const extractName = (text: string): string => {
  const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
  
  // Look for name in first few lines
  for (let i = 0; i < Math.min(5, lines.length); i++) {
    const line = lines[i];
    
    if (line.includes('@') || line.includes('http') || line.includes('www.')) continue;
    
    if (line.toLowerCase().includes('name:')) {
      const name = line.split(':')[1]?.trim();
      if (name && isValidName(name)) return name;
    }
    
    if (line.toLowerCase().includes('full name:')) {
      const name = line.split(':')[1]?.trim();
      if (name && isValidName(name)) return name;
    }
    
    if (isValidName(line)) {
      return line;
    }
  }
  
  return '';
};

const isValidName = (text: string): boolean => {
  const words = text.split(/\s+/);
  
  if (words.length < 2 || words.length > 4) return false;
  
  for (const word of words) {
    if (word.length < 2 || word.length > 20) return false;
    if (!/^[A-Z][a-z]*$/.test(word) && !/^[A-Z][a-z]*\.?$/.test(word)) {
      return false;
    }
  }
  
  if (/\d/.test(text)) return false;
  
  return true;
};

const extractNameFromFile = (filename: string): string => {
  let name = filename
    .replace(/\.[^/.]+$/, '')
    .replace(/[_-]/g, ' ')
    .replace(/(resume|cv|application|cover.?letter|_)/gi, '')
    .trim();
  
  name = name.split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
  
  return name || 'Applicant';
};