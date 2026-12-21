import { Pipe, PipeTransform } from '@angular/core';
import { ROLE_LABELS, Role } from '../../core/models';

/** {{ 'InventoryManager' | roleLabel }} -> "Inventory Manager" */
@Pipe({ name: 'roleLabel' })
export class RoleLabelPipe implements PipeTransform {
  transform(role: Role | null | undefined): string {
    return role ? ROLE_LABELS[role] : '';
  }
}
