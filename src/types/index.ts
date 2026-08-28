export interface DossierFormData {
  title: string;
  description?: string;
  serviceId: string;
  categoryId: string;
  genreId: string;
  dossierTypeId: string;
  priorityId: string;
  confidentialityId: string;
  deadline?: string;
}
