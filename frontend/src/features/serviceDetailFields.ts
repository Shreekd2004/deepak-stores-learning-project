export type ServiceDetailFieldType =
  | 'text'
  | 'number'
  | 'select'
  | 'checkbox'

export interface ServiceDetailField {
  name: string
  label: string
  type: ServiceDetailFieldType
  required?: boolean
  min?: number
  max?: number
  options?: { value: string; label: string }[]
}

export const SERVICE_DETAIL_FIELDS: Record<string, ServiceDetailField[]> = {
  printing: [
    { name: 'document_type', label: 'Document type', type: 'text', required: true },
    { name: 'paper_size', label: 'Paper size', type: 'text', required: true },
    {
      name: 'colour_mode',
      label: 'Colour mode',
      type: 'select',
      required: true,
      options: [
        { value: 'colour', label: 'Colour' },
        { value: 'black_and_white', label: 'Black & White' },
      ],
    },
    {
      name: 'sides',
      label: 'Sides',
      type: 'select',
      required: true,
      options: [
        { value: 'single', label: 'Single-sided' },
        { value: 'double', label: 'Double-sided' },
      ],
    },
    { name: 'copies', label: 'Copies', type: 'number', required: true, min: 1 },
    { name: 'finishing', label: 'Finishing (optional)', type: 'text' },
  ],
  binding: [
    { name: 'binding_type', label: 'Binding type', type: 'text', required: true },
    { name: 'page_count', label: 'Page count', type: 'number', required: true, min: 1 },
    { name: 'copies', label: 'Copies', type: 'number', required: true, min: 1 },
    { name: 'cover_preference', label: 'Cover preference', type: 'text', required: true },
  ],
  photocopying: [
    { name: 'paper_size', label: 'Paper size', type: 'text', required: true },
    {
      name: 'colour_mode',
      label: 'Colour mode',
      type: 'select',
      required: true,
      options: [
        { value: 'colour', label: 'Colour' },
        { value: 'black_and_white', label: 'Black & White' },
      ],
    },
    {
      name: 'sides',
      label: 'Sides',
      type: 'select',
      required: true,
      options: [
        { value: 'single', label: 'Single-sided' },
        { value: 'double', label: 'Double-sided' },
      ],
    },
    { name: 'copies', label: 'Copies', type: 'number', required: true, min: 1 },
    {
      name: 'originals_brought_to_shop',
      label: 'I will bring the original documents to the shop',
      type: 'checkbox',
    },
  ],
  tshirt: [
    { name: 'shirt_colour', label: 'Shirt colour', type: 'text', required: true },
    { name: 'size', label: 'Size', type: 'text', required: true },
    { name: 'quantity', label: 'Quantity', type: 'number', required: true, min: 1 },
    { name: 'print_placement', label: 'Print placement', type: 'text', required: true },
  ],
}